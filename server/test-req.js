const axios = require('axios');

async function run() {
  try {
    console.log('Sending first request...');
    const res = await axios.post('http://localhost:5000/api/auth/register', {
      username: 'testuserrrr111',
      email: 'testuserrrr111@abc.com',
      password: 'mypassword'
    });
    console.log('First success:', res.data);
    
    console.log('Sending duplicate request...');
    const res2 = await axios.post('http://localhost:5000/api/auth/register', {
      username: 'testuserrrr111', // same username
      email: 'another@abc.com',
      password: 'mypassword'
    });
    console.log('Second success:', res2.data);
  } catch (err) {
    console.log('Caught Error:', err.response?.status, err.response?.data, err.message);
  }
}

run();
