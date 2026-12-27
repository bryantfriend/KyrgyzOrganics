export function validateSaaelArtwork(intent) {
 var file=intent.payload.file;
 var valid=file && ['image/png','image/jpeg','image/webp','image/gif'].includes(file.type) && file.size>0 && file.size<5*1024*1024;
 return {ok:Boolean(valid),errors:valid?[]:['Choose a PNG, JPEG, WebP or GIF smaller than 5 MB.'],intent:intent};
}
