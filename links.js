'use strict';
function essayLink(value){
 if(typeof value!=='string'||!/^https?:\/\/[^/?#]/i.test(value)||/[\s\\\x00-\x1f\x7f]/.test(value))return '';
 try{
  const url=new URL(value);
  if(!url.hostname||url.username||url.password||value.split(/[/?#]/)[2].includes('@'))return '';
  return url.href;
 }catch{return ''}
}
