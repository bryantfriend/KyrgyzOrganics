import { auth, db, storage } from '../../../firebase-config.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';
import { doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import registry from '../../../ICF/engine/intentRegistry.js';
import pipeline from '../../../ICF/engine/pipeline.js';
import { createSaveSaaelSettingsIntent } from '../../../ICF/Intents/SaveSaaelSettingsIntent.js';
import { createUploadSaaelArtworkIntent } from '../../../ICF/Intents/UploadSaaelArtworkIntent.js';

if (!registry.hasIntent('SaveSaaelSettingsIntent')) registry.registerIntent('SaveSaaelSettingsIntent', createSaveSaaelSettingsIntent);
if (!registry.hasIntent('UploadSaaelArtworkIntent')) registry.registerIntent('UploadSaaelArtworkIntent', createUploadSaaelArtworkIntent);
export async function loadSaaelIdentity() {
 var user = auth.currentUser;
 if (!user) return null;
 var token = await user.getIdTokenResult(true);
 return {uid:user.uid, claims:token.claims};
}
export async function loadSaaelSettings() {
 var snapshot = await getDoc(doc(db, 'storefront_configs', 'saael-s'));
 return snapshot.exists() ? snapshot.data() : {companyId:'saael-s'};
}
export async function uploadSaaelImage(file) {
 var user=auth.currentUser;
 if(!user)throw new Error('Sign in before uploading artwork.');
 var repository={loadIdentity:loadSaaelIdentity,upload:async function uploadArtwork(value){
  var suffix = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[value.type];
  var target = ref(storage,'stores/saael-s/media/website/'+crypto.randomUUID()+'.'+suffix);
  await uploadBytes(target,value,{contentType:value.type});
  return getDownloadURL(target);
 }};
 var created=registry.createIntent('UploadSaaelArtworkIntent',{actor:{id:user.uid},file:file,repository:repository});
 if(!created.ok)throw new Error(created.errors.join(' '));
 var result=await pipeline.run(created.intent);
 if(!result.ok)throw new Error((result.errors||['Unable to upload artwork.']).join(' '));
 return result.data;
}
export async function saveSaaelSettings(config) {
 var user = auth.currentUser;
 if (!user) throw new Error('Sign in before saving website settings.');
 var repository = {
  loadIdentity: async function loadIdentity() {
   return loadSaaelIdentity();
  },
  save: async function save(value) { await setDoc(doc(db, 'storefront_configs', 'saael-s'), value, { merge: true }); }
 };
 var created = registry.createIntent('SaveSaaelSettingsIntent', { actor: { id: user.uid }, config: config, repository: repository });
 if (!created.ok) throw new Error(created.errors.join(' '));
 var result = await pipeline.run(created.intent);
 if (!result.ok) throw new Error((result.errors || ['Unable to save settings.']).join(' '));
 return result;
}
