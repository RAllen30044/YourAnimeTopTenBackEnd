#!/usr/bin/env node

// const { spawn } = require('node:child_process')
// const { rmSync } = require('node:fs')

// const env = { ...process.env }

// // Remove the compiled config so Prisma uses prisma.config.ts.
// // (prisma.config.js is created during the build and Prisma can't read it.)
// rmSync('/app/prisma.config.js', { force: true })

// ;(async() => {
//   // If running the web server then migrate existing database
//   if (process.argv.slice(2).join(' ') === 'npm run start') {
//     await exec('npx prisma migrate deploy --config prisma.config.ts')
//   }

//   // launch application
//   await exec(process.argv.slice(2).join(' '))
// })()

// function exec(command) {
//   const child = spawn(command, { shell: true, stdio: 'inherit', env })
//   return new Promise((resolve, reject) => {
//     child.on('exit', code => {
//       if (code === 0) {
//         resolve()
//       } else {
//         reject(new Error(`${command} failed rc=${code}`))
//       }
//     })
//   })
// }

// #!/usr/bin/env node

// #!/usr/bin/env node

const { spawn } = require('node:child_process')
const { rmSync } = require('node:fs')

const env = { ...process.env }

// Remove the compiled config so Prisma uses prisma.config.ts.
// (prisma.config.js is created during the build and Prisma can't read it.)
rmSync('/app/prisma.config.js', { force: true })

;(async() => {
  // If running the web server then migrate existing database
  if (process.argv.slice(2).join(' ') === 'npm run start') {
    await exec('npx prisma migrate deploy --config prisma.config.ts')

    // Shows in `fly logs` whether the seed secret reached the app.
    console.log(`SEED_ON_START = ${env.SEED_ON_START}`)

    // One-time data load: only runs while the SEED_ON_START secret is "true".
    // Remove the secret after the seed finishes (fly secrets unset SEED_ON_START).
     if ((env.SEED_ON_START || '').trim().toLowerCase() === 'true') {
      try {
        await exec('npm run seed')
      } catch (e) {
        console.error('Seed failed, starting the server anyway:', e.message)
      }
    }
  }

  // launch application
  await exec(process.argv.slice(2).join(' '))
})()

function exec(command) {
  const child = spawn(command, { shell: true, stdio: 'inherit', env })
  return new Promise((resolve, reject) => {
    child.on('exit', code => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`${command} failed rc=${code}`))
      }
    })
  })
}