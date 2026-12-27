import test from 'node:test';
import assert from 'node:assert/strict';
import {profileCopy,namePatch,updateOwnProfile} from '../domain/personal-profile.mjs';
test('all five languages have complete profile copy',()=>{
 const copies=['ca','es','en','fr','it'].map(profileCopy);
 for(const copy of copies)assert.ok(Object.values(copy).every(Boolean));
 assert.equal(new Set(copies.map(c=>c.security)).size,5);
});
test('name change preserves existing nested preferences, excluding unrelated metadata from the patch',()=>{
 const user={user_metadata:{vola:{currency:'EUR',units:'metric'},language:'ca'}};
 assert.deepEqual(namePatch(user,' Eva ',' Example '),{data:{vola:{currency:'EUR',units:'metric',first:'Eva',last:'Example'}}});
 assert.throws(()=>namePatch(user,'x'.repeat(71),''));
});
test('verified own account receives only the intended change',async()=>{
 const user={id:'a',user_metadata:{vola:{currency:'EUR'}}};let writes=[];
 const auth={getUser:async()=>({data:{user}}),updateUser:async(attrs,opts)=>{writes.push([attrs,opts]);return {data:{user}}}};
 const options={auth,owner:'a',current:()=>true,offline:()=>false,redirect:'https://fixture.invalid/'};
 await updateOwnProfile({...options,change:u=>namePatch(u,'A','B')});
 await updateOwnProfile({...options,change:{email:'a@example.invalid'}});
 assert.deepEqual(writes.map(x=>x[0]),[{data:{vola:{currency:'EUR',first:'A',last:'B'}}},{email:'a@example.invalid'}]);
});
test('offline, account mismatch, or switch during verification never writes',async()=>{
 let active=true,writes=0;
 const auth={getUser:async()=>({data:{user:{id:'b'}}}),updateUser:async()=>{writes++;return {data:{user:{id:'a'}}}}};
 const options={auth,owner:'a',current:()=>active,offline:()=>false,change:{password:'synthetic'}};
 await assert.rejects(updateOwnProfile(options));
 await assert.rejects(updateOwnProfile({...options,offline:()=>true}));
 auth.getUser=async()=>{active=false;return {data:{user:{id:'a'}}}};
 await assert.rejects(updateOwnProfile(options));assert.equal(writes,0);
});
test('a late response from another account or error is not accepted',async()=>{
 const auth={getUser:async()=>({data:{user:{id:'a'}}}),updateUser:async()=>({data:{user:{id:'b'}}})};
 const options={auth,owner:'a',current:()=>true,offline:()=>false,change:{email:'a@example.invalid'}};
 await assert.rejects(updateOwnProfile(options));
 auth.updateUser=async()=>({error:{message:'failure'}});
 await assert.rejects(updateOwnProfile(options));
});
