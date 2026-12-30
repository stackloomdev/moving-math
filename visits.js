// Counts visits on the official site, without cookies. Copies hosted anywhere else never load the counter,
// and a page shown inside another one, like the lesson in the player, is not counted twice
if (location.hostname === 'moving-math.pjstack.dev' && self === top) {
  const counter = document.createElement('script')
  counter.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  counter.dataset.cfBeacon = JSON.stringify({ token: '302c43e03d034d22b6f07ec1f4f0b200', spa: false })
  document.body.append(counter)
}
