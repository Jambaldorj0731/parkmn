const API_BASE='http://localhost:3000/api';
async function post(path, payload){
  const response=await fetch(API_BASE+path,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(payload)
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.message || 'Алдаа гарлаа');
  return data;
}
function saveAuth(token,user,remember){
  localStorage.setItem('parkgo_exact_token', token);
  localStorage.setItem('parkgo_exact_user', JSON.stringify(user));
  if(remember) localStorage.setItem('parkgo_exact_saved_email', user.email || '');
  else localStorage.removeItem('parkgo_exact_saved_email');
}
function savedEmail(){ return localStorage.getItem('parkgo_exact_saved_email') || ''; }
