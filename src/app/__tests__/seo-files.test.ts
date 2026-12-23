import { fetchCategoryTree, serverGet } from '@/catalog/server-api'
import robots from '../robots'
import sitemap from '../sitemap'

jest.mock('@/catalog/server-api', () => ({
  fetchCategoryTree: jest.fn(),
  serverGet: jest.fn(),
}))

const tree = jest.mocked(fetchCategoryTree)
const products = serverGet as jest.Mock

const node = (path: string, children: unknown[] = []) => ({ path, children })

describe('search engine files', () => {
  beforeEach(() => {
    process.env.NEXTAUTH_URL = 'https://shop.example.test/'
    tree.mockReset()
    products.mockReset()
  })

  afterEach(() => {
    delete process.env.NEXTAUTH_URL
  })

  it('keeps private pages out of search engines and points to the sitemap', () => {
    expect(robots()).toEqual({
      rules: {
        userAgent: '*',
        disallow: ['/account', '/checkout', '/admin', '/reset-password', '/api'],
      },
      sitemap: 'https://shop.example.test/sitemap.xml',
    })
  })

  it('lists home, legal, every category and every page of products', async () => {
    tree.mockResolvedValue([node('backpacks', [node('backpacks/city')])] as never)
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ slug: `item-${index}` }))
    products.mockResolvedValueOnce(firstPage).mockResolvedValueOnce([{ slug: 'last-item' }])

    const urls = (await sitemap()).map((entry) => entry.url)

    expect(urls.slice(0, 6)).toEqual([
      'https://shop.example.test/',
      'https://shop.example.test/terms',
      'https://shop.example.test/privacy',
      'https://shop.example.test/returns',
      'https://shop.example.test/c/backpacks',
      'https://shop.example.test/c/backpacks/city',
    ])
    expect(urls).toHaveLength(107)
    expect(urls.at(-1)).toBe('https://shop.example.test/p/last-item')
    expect(products.mock.calls).toEqual([
      ['/products', { page: '1', limit: '100' }],
      ['/products', { page: '2', limit: '100' }],
    ])
  })

  it('fails instead of publishing a partial list', async () => {
    tree.mockResolvedValue([])
    products.mockRejectedValue(new Error('catalog is down'))

    await expect(sitemap()).rejects.toThrow('catalog is down')
  })
})
