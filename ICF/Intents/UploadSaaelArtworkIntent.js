import { validateSaaelArtwork } from '../Stages/Validators/domain/saael/validateSaaelArtwork.js';
import { normalizeSaaelSettings } from '../Stages/Normalizers/domain/saael/normalizeSaaelSettings.js';
import { addSaaelSettingsContext } from '../Stages/ContextProviders/domain/saael/addSaaelSettingsContext.js';
import { authorizeSaaelSettings } from '../Stages/Authorizers/domain/saael/authorizeSaaelSettings.js';
import { processSaaelArtwork } from '../Stages/Processors/domain/saael/processSaaelArtwork.js';
import { emitSaaelArtwork } from '../Stages/Emitters/domain/saael/emitSaaelArtwork.js';
export function createUploadSaaelArtworkIntent(options) {
 return {type:'UploadSaaelArtworkIntent',actor:options.actor,payload:{file:options.file},context:{repository:options.repository},meta:{source:'admin',createdAt:Date.now()},stages:{
  Validate:{validateSaaelArtwork:validateSaaelArtwork},Normalize:{normalizeSaaelSettings:normalizeSaaelSettings},AddContext:{addSaaelSettingsContext:addSaaelSettingsContext},Authorize:{authorizeSaaelSettings:authorizeSaaelSettings},Process:{processSaaelArtwork:processSaaelArtwork},Emit:{emitSaaelArtwork:emitSaaelArtwork}
 }};
}
