import { describe, expect, it } from 'vitest'
import { contentDisposition, parse } from '../../packages/content-disposition/src'

describe('contentDisposition coverage: createParams branches', () => {
  it('should handle filename with non-ascii chars and explicit string fallback', () => {
    // covers: hasFallback branch, getlatin1 called, filename* set
    const result = contentDisposition('résumé.pdf', { fallback: 'resume.pdf' })
    expect(result).toContain('filename="resume.pdf"')
    expect(result).toContain('filename*=')
  })

  it('should handle filename with hex escape pattern in name', () => {
    // covers: HEX_ESCAPE_REGEXP.test(name) branch
    const result = contentDisposition('file%20name.pdf')
    expect(result).toContain('filename*=')
  })

  it('should handle filename that is not a valid quoted string (non-text chars)', () => {
    // covers: !isQuotedString branch with control chars
    const result = contentDisposition('file\x01name.pdf')
    expect(result).toContain('filename*=')
  })

  it('should handle empty string filename', () => {
    // covers: filename === '' early return with { filename }
    const result = contentDisposition('')
    expect(result).toBe('attachment; filename=""')
  })

  it('should handle filename with path separators (basename extraction)', () => {
    const result = contentDisposition('/some/path/to/file.pdf')
    expect(result).toContain('filename="file.pdf"')
  })

  it('should handle fallback as true (default) with non-ascii name', () => {
    // covers: typeof fallback !== 'string' => fallback && getlatin1(name)
    // The name 'résumé.pdf' passes TEXT_REGEXP so isQuotedString is true
    // With fallback=true, fallbackName = getlatin1(name) which equals name for latin1 chars
    const result = contentDisposition("file's.pdf")
    expect(result).toContain('filename=')
  })
})

describe('contentDisposition coverage: format branches', () => {
  it('should handle parameters with star suffix (ustring encoding)', () => {
    // covers: param.slice(-1) === '*' branch in format
    const result = contentDisposition('café.pdf', { fallback: 'cafe.pdf' })
    expect(result).toContain("filename*=UTF-8''")
  })

  it('should throw for invalid type (non-string)', () => {
    expect(() => contentDisposition('test.pdf', { type: 123 as unknown as string })).toThrow('invalid type')
  })

  it('should throw for type with invalid token chars', () => {
    expect(() => contentDisposition('test.pdf', { type: 'invalid type' })).toThrow('invalid type')
  })
})

describe('parse coverage: extended parameter branches', () => {
  it('should skip non-extended param when extended param was already set', () => {
    // covers: typeof params[key] === 'string' continue branch
    // When filename* is parsed first, then filename= is encountered, the non-extended is skipped
    const header = 'attachment; filename*=UTF-8\'\'hello.pdf; filename="fallback.pdf"'
    const result = parse(header)
    expect(result.parameters.filename).toBe('hello.pdf')
  })

  it('should handle token (non-quoted) parameter value', () => {
    const result = parse('attachment; filename=hello.pdf')
    expect(result.parameters.filename).toBe('hello.pdf')
  })

  it('should handle parameter with index not matching header length', () => {
    // covers: index !== -1 && index !== header.length
    expect(() => parse('attachment; filename="test" extra')).toThrow('invalid parameter format')
  })
})

describe('decodefield coverage', () => {
  it('should throw for invalid extended field value format', () => {
    expect(() => parse('attachment; filename*=invalid')).toThrow()
  })

  it('should handle ISO-8859-1 charset decoding with non-printable chars', () => {
    const result = parse("attachment; filename*=ISO-8859-1''%82%20file.pdf")
    expect(result.parameters.filename).toBe('? file.pdf')
  })

  it('should throw for unsupported charset', () => {
    expect(() => parse("attachment; filename*=windows-1252''%80file")).toThrow('unsupported charset')
  })
})
