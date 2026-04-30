// import db from "./config/db.js"

// function expireOldCodes () {
//   console.log("Running code expiration check...")

//   const expireCodesQuery = `
//     UPDATE verification_codes
//     SET used = 2
//     WHERE used = 0
//     AND created_at < DATE_SUB(NOW(), INTERVAL 2 MINUTE)
//   `

//   db.query(expireCodesQuery, [], (err, result) => {
//     if (err) {
//       console.error("Error expiring old verification codes:", err)
//     } else {
//       console.log(`Checked for expired codes. Affected rows: ${result.affectedRows}`)
//       if (result.affectedRows === 0) {
//         // Let's check if there are any records that should be expired
//         const checkQuery = `
//           SELECT id, code, created_at FROM verification_codes
//           WHERE used = 0
//           AND created_at < DATE_SUB(NOW(), INTERVAL 2 MINUTE)
//         `
//         db.query(checkQuery, [], (checkErr, checkResult) => {
//           if (checkErr) {
//             console.error("Error checking for codes:", checkErr)
//           } else {
//             console.log(`Found ${checkResult.length} codes that should be expired:`, checkResult)
//           }
//         })
//       }
//     }
//   })
// }

// expireOldCodes()