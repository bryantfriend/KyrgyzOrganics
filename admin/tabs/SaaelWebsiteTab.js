import { mountStudio } from '../../storefront/brands/saael/studio.js';
import { BaseTab } from './BaseTab.js';
import { getSelectedCompanyId } from '../../store-context.js';
import { auth } from '../../firebase-config.js';
import { mountSaaelEditor } from '../../storefront/brands/saael/admin-editor.js';
import { resolveSaaelContent } from '../../storefront/brands/saael/content.js';
import { validateSaaelContent } from '../../storefront/brands/saael/validation.js';
import { canManageSaael } from '../../storefront/brands/saael/permissions.js';
import { loadSaaelIdentity, loadSaaelSettings, saveSaaelSettings, uploadSaaelImage } from '../../storefront/brands/saael/settings-repository.js';

export class SaaelWebsiteTab extends BaseTab {
 constructor() { super('website'); this.generation=0; }
 async init() { await this.load(); }
 onShow() { if(!this.editor) return this.load(); }
 onHide() { this.pause(); }
 onStoreChanged() { this.pause(); if(getSelectedCompanyId()==='saael-s'&&this.container.style.display!=='none') return this.load(); }
 pause() { this.detachPreview?.(); this.generation++; this.editor=null; this.dirty=false; this.container.replaceChildren(); }
 pauseLiveUpdates() { this.pause(); }
 resumeLiveUpdates() { if(this.container.style.display!=='none')this.load(); }
 async load() {
  const generation=++this.generation;
  this.container.textContent='Checking website access…';
  try {
   const identity=await loadSaaelIdentity();
   if(generation!==this.generation)return;
   if(getSelectedCompanyId()!=='saael-s'||!canManageSaael(identity)) { this.container.textContent='Your account does not have permission to edit the SaaEl website. Ask the store owner to assign website access.';return; }
   const config=await loadSaaelSettings();
   if(generation!==this.generation)return;
   this.saved=resolveSaaelContent(config.content?.saael);this.uid=identity.uid;
   this.container.innerHTML=`
    <h2>Saikal’s studio</h2>
    <form id="saaelWebsiteForm">
     <div class="studio-tools">
      <button type="submit" aria-label="Save website">Save website</button>
      <button type="button" data-tool="preview" aria-label="Preview changes">Preview</button>
      <button type="button" data-step-back disabled>↶ Undo</button>
      <details><summary>More</summary><div>
       <button type="button" data-tool="undo">Undo unsaved changes</button>
       <button type="button" data-tool="export">Download backup</button>
       <label>Restore backup <input type="file" accept="application/json,.json" data-tool="import"></label>
      </div></details>
      <p id="sa-website-status" role="status"></p>
     </div>
     <div data-editor-host></div>
    </form>
    <iframe title="Website draft preview" hidden style="width:100%;height:720px;border:1px solid #ddd" src="/storefront/brands/saael/editor-preview.html?v=board4"></iframe>`;
   const form=this.container.querySelector('form');const frame=this.container.querySelector('iframe');
   this.mount(this.saved);
   const back=form.querySelector('[data-step-back]');
   const publish=form.querySelector('[type=submit]');
   let baseline=JSON.stringify(this.editor.read()),last=baseline,previous=null,field;
   const reset=()=>{
    last=JSON.stringify(this.editor.read());previous=null;field=null;back.disabled=true;
    this.dirty=last!==baseline;
   };
   const draftStatus=()=>this.status(this.dirty?'Draft changed · Save website to publish.':'All changes saved.',this.dirty?'draft':'saved');
   form.addEventListener('focusout',()=>field=null);
   form.addEventListener('input',event=>{
    const next=JSON.stringify(this.editor.read());
    if(next===last)return;
    if(field!==event.target)previous=last;
    field=event.target.matches('textarea,input[type=text],input[type=url],input[type=number]')?event.target:null;
    last=next;back.disabled=false;this.dirty=last!==baseline;
    draftStatus();
   });
   form.addEventListener('studio-feedback',e=>{
    if(this.dirty)this.status(e.detail+' · In your draft','task');
   });
   back.onclick=()=>{
    if(!previous||publish.disabled)return;
    if(form.querySelector('input[type=file]:disabled'))return this.status('Wait for the upload to finish.','error');
    const destination=form.dataset.destination;
    const date=this.editor.scheduling.selectedDate();
    this.mount(JSON.parse(previous));reset();
    this.editor.scheduling.selectDate(date);
    if(destination)form.dispatchEvent(new CustomEvent('studio-select',{detail:{key:'section-'+destination}}));
    form.dispatchEvent(new Event('studio-preview'));
    this.status(this.dirty?'Last edit undone · Earlier edits are still in your draft.':'Last edit undone · No unpublished changes.',this.dirty?'draft':'saved');
   };
   form.addEventListener('submit',async event=>{
    event.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;
    try {
     this.checkContext();
     if(form.querySelector('input[type=file]:disabled'))throw new Error('Wait until the photo finishes uploading.');
     const content=this.editor.read();
     const errors=validateSaaelContent(content);
     if(errors.length)throw new Error(errors.join(' '));
     button.textContent='Saving…';this.status('Publishing your changes…','saving');
     await saveSaaelSettings({companyId:'saael-s',content:{saael:content}});
     if(generation!==this.generation)return;
     this.saved=content;
     baseline=JSON.stringify(content);
     this.dirty=JSON.stringify(this.editor.read())!==baseline;
     if(!this.dirty)reset();
     this.status(this.dirty?'Earlier changes saved. Save again to publish your latest edits.':'Your changes are live.',this.dirty?'draft':'saved');
    }
    catch(error){if(generation===this.generation)this.status('Not saved. '+error.message,'error');}
    finally{button.disabled=false;button.textContent='Save website';}
   });
   form.querySelector('[data-tool=undo]').onclick=()=>{
    const snapshot=last;
    this.mount(this.saved);reset();
    if(snapshot!==last){previous=snapshot;back.disabled=false}
    form.dispatchEvent(new Event('studio-preview'));
    this.status('Restored the published version.','saved');
   };
   form.querySelector('[data-tool=export]').onclick=()=>{const blob=new Blob([JSON.stringify(this.editor.read(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='saael-website-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
   form.querySelector('[data-tool=import]').onchange=async event=>{try{const file=event.target.files[0];if(!file)return;if(file.size>500000)throw new Error('Backup is too large.');const content=JSON.parse(await file.text());const errors=validateSaaelContent(content);if(errors.length)throw new Error(errors.join(' '));if(generation!==this.generation)return;const snapshot=last;this.mount(content);reset();previous=snapshot;back.disabled=false;form.dispatchEvent(new Event('studio-preview'));this.status('Backup restored to draft. Save website to publish.');}catch(error){this.status(error.message);}finally{event.target.value='';}};
   const sendPreview=()=>{if(generation===this.generation&&this.editor)frame.contentWindow.postMessage({type:'saael-preview',content:this.editor.read(),editing:form.classList.contains('visual-mode'),destination:form.dataset.destination},location.origin);};
   let timer;
   form.oninput=()=>{clearTimeout(timer);if(!frame.hidden)timer=setTimeout(sendPreview,250)};
   form.addEventListener('studio-preview',sendPreview);
   const receive=e=>{
    if(!frame.isConnected||generation!==this.generation)return window.removeEventListener('message',receive);
    if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='studio-select')form.dispatchEvent(new CustomEvent('studio-select',{detail:e.data}));
   };
   window.addEventListener('message',receive);
   this.detachPreview=()=>window.removeEventListener('message',receive);
   frame.addEventListener('load',sendPreview);
   this.status('Edit freely. Save website publishes your draft.','ready');
  } catch(error) { if(generation===this.generation)this.container.textContent='Unable to open website settings: '+error.message; }
 }
 checkContext() {if(getSelectedCompanyId()!=='saael-s'||auth.currentUser?.uid!==this.uid)throw new Error('Your account or selected store changed. Reopen Website before saving.');}
 mount(content) {const host=this.container.querySelector('[data-editor-host]');const page=host.dataset.page;host.replaceChildren();this.editor=mountSaaelEditor(host,{companyId:'saael-s',content:{saael:content}},{studio:true,editorId:'saael-website-settings',uploadImage:async file=>{this.checkContext();return uploadSaaelImage(file);}});mountStudio(host,page,this.editor);}
 status(message,state='draft') {
  const node=this.container.querySelector('#sa-website-status');
  if(!node)return;
  node.dataset.state=state;node.textContent=message;
  if(['saved','task'].includes(state)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   node.animate([{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260});
 }
}


