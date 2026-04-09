import { makeFetch } from 'supertest-fetch'
import { describe, expect, it } from 'vitest'
import { App, type Request, type Response } from '../../packages/app/src/index'

describe('Coverage: HEAD_HANDLER_MW', () => {
  it('should return 204 for HEAD requests when route handler calls next', async () => {
    const app = new App()

    // Register a GET route that calls next() instead of responding
    app.get('/data', (_req, _res, next) => next())

    const server = app.listen()
    const fetch = makeFetch(server)

    // HEAD will match this route, call next(), and then HEAD_HANDLER_MW will handle it
    const res = await fetch('/data', { method: 'HEAD' })
    expect(res.status).toBe(204)
  })
})

describe('Coverage: URIError handling in handler', () => {
  it('should return 400 when URL decoding throws URIError', async () => {
    const app = new App()

    app.get('/:param', (req, res) => res.send(req.params.param))

    const server = app.listen()
    const fetch = makeFetch(server)

    // %FF is a valid hex but can cause URIError in decodeURIComponent
    await fetch('/%FF%FE').expect(400)
  })
})

describe('Coverage: app.use with array of paths', () => {
  it('should handle use with an array of string paths', async () => {
    const app = new App()

    app.use(['/foo', '/bar'], (_req, res) => {
      res.send('matched')
    })

    const server = app.listen()
    const fetch = makeFetch(server)

    await fetch('/foo').expect(200, 'matched')
    await fetch('/bar').expect(200, 'matched')
  })
})

describe('Coverage: onErrorHandler parent delegation', () => {
  it('should delegate error to parent app onError when using default handler', async () => {
    const parent = new App({
      onError: (_err, _req, res) => {
        res.writeHead(503).end('parent handled')
      }
    })

    const child = new App()

    child.get('/fail', (_req, _res, next) => {
      next(new Error('boom'))
    })

    parent.use('/child', child)

    const server = parent.listen()
    const fetch = makeFetch(server)

    await fetch('/child/fail').expect(503, 'parent handled')
  })

  it('should handle error with status code from STATUS_CODES', async () => {
    const app = new App()

    app.use((_req, _res, next) => {
      next({ code: 503 })
    })

    const server = app.listen()
    const fetch = makeFetch(server)

    await fetch('/').expect(503)
  })
})

describe('Coverage: sub-app with parent passes to parentNext', () => {
  it('should call parentNext when sub-app has no matching routes', async () => {
    const parent = new App()
    const child = new App()

    // child has no routes at all
    parent.use('/child', child)
    parent.use((_req, res) => {
      res.send('parent fallback')
    })

    const server = parent.listen()
    const fetch = makeFetch(server)

    await fetch('/child/anything').expect(200, 'parent fallback')
  })
})

describe('Coverage: bindAppToReqRes disabled', () => {
  it('should not bind app to req and res when bindAppToReqRes is not set', async () => {
    const app = new App()

    app.use((req, res) => {
      res.json({ hasApp: !!req.app })
    })

    const server = app.listen()
    const fetch = makeFetch(server)

    await fetch('/').expect(200, { hasApp: false })
  })
})

describe('Coverage: networkExtensions enabled', () => {
  it('should set network properties when networkExtensions is enabled', async () => {
    const app = new App({
      settings: {
        networkExtensions: true
      }
    })

    app.use((req, res) => {
      res.json({
        protocol: req.protocol,
        secure: req.secure,
        ip: typeof req.ip
      })
    })

    const server = app.listen()
    const fetch = makeFetch(server)

    const res = await fetch('/')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.protocol).toBe('http')
    expect(body.secure).toBe(false)
  })
})

describe('Coverage: res.writableEnded guard in next', () => {
  it('should not call loop again if response is already ended', async () => {
    const app = new App()

    app.use((_req, res, next) => {
      res.end('done')
      // Call next after response is ended
      next()
    })

    app.use((_req, res) => {
      // This should not be called
      res.send('should not reach')
    })

    const server = app.listen()
    const fetch = makeFetch(server)

    await fetch('/').expect(200, 'done')
  })
})
