import { App } from '@tinyhttp/app'
import { jwt } from '@tinyhttp/jwt'
import jsonwebtoken from 'jsonwebtoken'
import { urlencoded } from 'milliparsec'

const app = new App()
const secretToken = process.env.JWT_SECRET || 'very secret key'

app.use(jwt({ secret: secretToken, algorithm: 'HS256' }))
app.use(urlencoded())

app.get('/', (_req, res) => {
  res.send('Go to "/login" page to login')
})

app.post('/login', (req, res) => {
  const { body } = req

  const expectedUser = process.env.ADMIN_USER || 'admin'
  const expectedPwd = process.env.ADMIN_PASSWORD || 'admin'

  if (body.user !== expectedUser || body.pwd !== expectedPwd) {
    res.send('Incorrect login')
    return
  }

  res
    .set('X-Token', jsonwebtoken.sign({ cool: true }, secretToken, { algorithm: 'HS256' }))
    .status(204)
    .end()
})

app.listen(3000)
