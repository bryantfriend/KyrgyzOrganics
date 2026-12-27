export async function processSaaelArtwork(intent) {
 intent.context.resultData = await intent.context.repository.upload(intent.payload.file);
 return {ok:true,intent:intent};
}
