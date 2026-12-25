// Gives every page a driver name, so rooms open without asking for one.
module.exports=browser=>{
 const open=browser.newPage.bind(browser)
 browser.newPage=async options=>{
   const page=await open(options)
   await page.addInitScript(()=>{try{localStorage.driverName??='Tester'}catch{}})
   return page
 }
 return browser
}
