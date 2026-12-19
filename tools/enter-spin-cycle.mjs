// Browser-only input so the same check works against the public build.
export async function enterSpinCycle(p){
 await p.waitForSelector('.words')
}
