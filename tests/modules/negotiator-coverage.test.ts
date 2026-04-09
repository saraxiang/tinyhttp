import { describe, expect, it } from 'vitest'
import { Negotiator } from '../../packages/accepts/src/negotiator'

function createRequest(headers: Record<string, string | undefined> = {}) {
  return { headers }
}

describe('Negotiator coverage: charset branches', () => {
  it('should return empty when accept-charset is empty string', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-charset': '' }))
    expect(negotiator.charsets()).toEqual([])
  })

  it('should handle charset with multiple quality params separated by semicolons', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-charset': 'utf-8;q=0.8;extra=1' }))
    expect(negotiator.charsets()).toEqual(['utf-8'])
  })

  it('should handle wildcard charset with provided list returning all provided', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-charset': '*;q=0.5' }))
    expect(negotiator.charsets(['utf-8', 'ascii'])).toEqual(['utf-8', 'ascii'])
  })

  it('should return provided charsets sorted by specificity over wildcard', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-charset': 'utf-8, *;q=0.1' }))
    expect(negotiator.charsets(['utf-8', 'ascii'])).toEqual(['utf-8', 'ascii'])
  })
})

describe('Negotiator coverage: encoding branches', () => {
  it('should handle wildcard encoding with provided list', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-encoding': '*;q=0.5' }))
    expect(negotiator.encodings(['gzip', 'br'])).toEqual(['gzip', 'br'])
  })

  it('should handle identity explicitly listed in accept-encoding', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-encoding': 'identity, gzip' }))
    const encodings = negotiator.encodings()
    expect(encodings).toContain('identity')
    expect(encodings).toContain('gzip')
  })

  it('should handle encoding with case-insensitive matching', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-encoding': 'GZIP' }))
    expect(negotiator.encodings(['gzip'])).toEqual(['gzip'])
  })

  it('should handle malformed encoding', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-encoding': ';;;' }))
    const encodings = negotiator.encodings()
    expect(encodings).toContain('identity')
  })
})

describe('Negotiator coverage: language branches', () => {
  it('should handle prefix matching where spec prefix matches provided full language', () => {
    // specifyLanguage: spec.prefix === p.full (s |= 2)
    const negotiator = new Negotiator(createRequest({ 'accept-language': 'en' }))
    expect(negotiator.languages(['en-US', 'en-GB'])).toEqual(['en-US', 'en-GB'])
  })

  it('should handle spec.full matching provided prefix (s |= 1)', () => {
    // specifyLanguage: spec.full === p.prefix (s |= 1)
    const negotiator = new Negotiator(createRequest({ 'accept-language': 'en-US' }))
    expect(negotiator.languages(['en'])).toEqual(['en'])
  })

  it('should handle no matching language', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-language': 'fr' }))
    expect(negotiator.languages(['de'])).toEqual([])
  })

  it('should handle empty accept-language (empty string)', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-language': '' }))
    expect(negotiator.languages()).toEqual([])
  })

  it('should handle language with quality params', () => {
    const negotiator = new Negotiator(createRequest({ 'accept-language': 'en-US;q=0.9, fr;q=0.8' }))
    const languages = negotiator.languages()
    expect(languages).toEqual(['en-US', 'fr'])
  })
})

describe('Negotiator coverage: mediaType branches', () => {
  it('should handle media type with subtype wildcard matching type but not subtype', () => {
    // specifyMediaType: spec.subtype !== '*' and spec.subtype !== p.subtype
    const negotiator = new Negotiator(createRequest({ accept: 'text/html' }))
    expect(negotiator.mediaTypes(['text/plain'])).toEqual([])
  })

  it('should handle media type with type mismatch and not wildcard', () => {
    // specifyMediaType: spec.type !== '*' and spec.type !== p.type
    const negotiator = new Negotiator(createRequest({ accept: 'text/html' }))
    expect(negotiator.mediaTypes(['application/json'])).toEqual([])
  })

  it('should handle media type params with wildcard value', () => {
    // specifyMediaType: spec.params[k] === '*'
    const negotiator = new Negotiator(createRequest({ accept: 'text/html;level=*' }))
    expect(negotiator.mediaTypes(['text/html;level=1', 'text/html;level=2'])).toEqual([
      'text/html;level=1',
      'text/html;level=2'
    ])
  })

  it('should handle media type params mismatch', () => {
    // specifyMediaType: params don't match and not wildcard
    const negotiator = new Negotiator(createRequest({ accept: 'text/html;level=1' }))
    expect(negotiator.mediaTypes(['text/html;level=2'])).toEqual([])
  })

  it('should handle media type with quoted param containing comma (splitMediaTypes)', () => {
    // splitMediaTypes: quoteCount is odd, so commas inside quotes are joined
    const negotiator = new Negotiator(createRequest({ accept: 'text/html;foo="a,b,c", application/json' }))
    expect(negotiator.mediaTypes()).toEqual(['text/html', 'application/json'])
  })

  it('should handle media type with quoted param containing semicolon (splitParameters)', () => {
    // splitParameters: quoteCount is odd, so semicolons inside quotes are joined
    const negotiator = new Negotiator(createRequest({ accept: 'text/html;foo="a;b;c"' }))
    expect(negotiator.mediaTypes()).toEqual(['text/html'])
  })

  it('should handle empty accept header returning empty', () => {
    const negotiator = new Negotiator(createRequest({ accept: '' }))
    expect(negotiator.mediaTypes()).toEqual([])
  })

  it('should handle media type with no params and provided types with params', () => {
    const negotiator = new Negotiator(createRequest({ accept: 'text/html' }))
    expect(negotiator.mediaTypes(['text/html;level=1'])).toEqual(['text/html;level=1'])
  })

  it('should handle case-insensitive media type matching', () => {
    const negotiator = new Negotiator(createRequest({ accept: 'TEXT/HTML' }))
    expect(negotiator.mediaTypes(['text/html'])).toEqual(['text/html'])
  })

  it('should handle param key-value with no = sign (splitKeyValuePair)', () => {
    // splitKeyValuePair: when no = found, returns [str, '']
    const negotiator = new Negotiator(createRequest({ accept: 'text/html;level' }))
    expect(negotiator.mediaTypes()).toEqual(['text/html'])
  })
})
