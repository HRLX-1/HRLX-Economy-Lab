'use strict';
const crypto=require('crypto');
const SCHEMA=1;
function digest(x){return crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');}
function pack(state){const json=JSON.stringify(state);return {schema:SCHEMA,sha256:crypto.createHash('sha256').update(json).digest('hex'),state:JSON.parse(json)};}
function unpack(save){if(!save||save.schema!==SCHEMA||!save.state)throw Error('unsupported save schema');if(digest(save.state)!==save.sha256)throw Error('save integrity mismatch');return JSON.parse(JSON.stringify(save.state));}
// Own serializable state only. External references and Maps are explicitly reattached by the caller.
function own(obj,exclude=[]){return Object.fromEntries(Object.entries(obj).filter(([k])=>!exclude.includes(k)));}
function hydrate(C,s,refs={}){return Object.assign(Object.create(C.prototype),s,refs);}
module.exports={pack,unpack,digest,own,hydrate};
