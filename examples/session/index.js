import { App } from '@tinyhttp/app'
import { urlencoded } from 'milliparsec'
import getSession from 'next-session'

const app = new App()

app.use(urlencoded())

app.use(async (req, res, next) => {
  req.session = await getSession({
    secret: process.env.SESSION_SECRET || 'super secret text'
  })(req, res)
  next()
})

app.get('/', (_req, res) => {
  res.send('Go to "/login" page to login')
})

app.post('/login', async (req, res) => {
  const { body } = req

  console.log(`Received body: ${JSON.stringify(req.body)}`)

  const expectedUser = process.env.ADMIN_USER || 'admin'
  const expectedPwd = process.env.ADMIN_PASSWORD || 'admin'

  if (body.user !== expectedUser || body.pwd !== expectedPwd) {
    res.send('Incorrect login')
    return
  }

  req.session.isLoggedIn = true
  req.session.user = 'admin'

  res.status(204).end()
})

app.get('/admin', async (req, res) => {
  if (!req.session.isLoggedIn) {
    res.status(403).send('Authorized personnel only!')
    return
  }

  return res.send(`Welcome ${req.session.user}`)
})

app.listen(3000)
