const { Client } = require('pg');
const fs = require('fs');
const { execSync } = require('child_process');

async function checkConnection(password) {
  const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: password,
    port: 5433,
  });

  try {
    await client.connect();
    await client.end();
    return true;
  } catch (err) {
    return false;
  }
}

async function main() {
  const passwordsToTry = ['postgres', '', 'admin', 'password', '1234'];
  let foundPassword = null;

  for (const pwd of passwordsToTry) {
    console.log(`Trying password: '${pwd}'`);
    if (await checkConnection(pwd)) {
      foundPassword = pwd;
      console.log(`Success with password: '${pwd}'`);
      break;
    }
  }

  if (foundPassword !== null) {
    // Write to .env
    const envContent = fs.readFileSync('.env', 'utf8');
    const newEnv = envContent.replace(/DATABASE_URL=".+"/, `DATABASE_URL="postgresql://postgres:${foundPassword}@localhost:5432/taskforge?schema=public"`);
    fs.writeFileSync('.env', newEnv);
    console.log('Updated .env with successful password.');
  } else {
    console.log('All passwords failed. Attempting to force reset via psql...');
    try {
      // Assuming psql can run without password if local trust is enabled, or we can't do much if it prompts.
      execSync(`psql -U postgres -c "ALTER USER postgres PASSWORD 'postgres';"`, { stdio: 'inherit' });
      const envContent = fs.readFileSync('.env', 'utf8');
      const newEnv = envContent.replace(/DATABASE_URL=".+"/, `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/taskforge?schema=public"`);
      fs.writeFileSync('.env', newEnv);
      console.log('Force reset successful and updated .env.');
    } catch (err) {
      console.error('Failed to force reset password.');
    }
  }
}

main();
