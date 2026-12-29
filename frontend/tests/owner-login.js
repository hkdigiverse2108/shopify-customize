// Supply a disposable test store. Never run write tests on a live store.
export async function ownerLogin(request, baseURL) {
  const { BN_TEST_OWNER: email, BN_TEST_PASSWORD: password } = process.env;
  if(!email||!password)throw Error('Set BN_TEST_OWNER and BN_TEST_PASSWORD for a disposable test store.');
  const login=await request.post('/api/auth/login',{
    headers:{Origin:baseURL,'X-BlockNest':'1'},data:{email,password}
  });
  if(!login.ok()||(await login.json()).user.role!=='owner')throw Error('Test owner login failed.');
}
