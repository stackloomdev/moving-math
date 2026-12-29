// Scattering the points takes a few hundred milliseconds, so it runs in a worker to keep the opening smooth
import { builders } from './shapes.js'

onmessage = ({ data: { count, order } }) => {
  for (const key of order) {
    const points = builders[key](count)
    postMessage({ key, points }, [points.buffer])
  }
}
