import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { fetchCatalog } from '../../services/catalog'
import './index.scss'

export default function Index () {
  const [categories, setCategories] = useState([{ id: 'all', name: '全部' }])
  const [products, setProducts] = useState([])
  const [activeCategoryId, setActiveCategoryId] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const visibleProducts = useMemo(() => {
    if (activeCategoryId === 'all') {
      return products
    }
    return products.filter((product) => product.categoryId === activeCategoryId)
  }, [activeCategoryId, products])

  useLoad(() => {
    loadCatalog()
  })

  async function loadCatalog () {
    setIsLoading(true)
    setError('')

    try {
      const catalog = await fetchCatalog({ request: Taro.request })
      setCategories(catalog.categories)
      setProducts(catalog.products)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '商品加载失败，请稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View className='catalog-page'>
      <View className='catalog-hero'>
        <View>
          <Text className='catalog-kicker'>Hardware Catalog</Text>
          <Text className='catalog-title'>五金商品</Text>
        </View>
        <Text className='catalog-count'>{products.length} 件</Text>
      </View>

      <ScrollView className='category-scroll' scrollX>
        <View className='category-list'>
          {categories.map((category) => (
            <View
              key={category.id}
              className={`category-pill ${activeCategoryId === category.id ? 'is-active' : ''}`}
              onClick={() => setActiveCategoryId(category.id)}
            >
              <Text>{category.name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {isLoading && (
        <View className='state-panel'>
          <Text>正在加载商品...</Text>
        </View>
      )}

      {!isLoading && error && (
        <View className='state-panel'>
          <Text className='state-title'>加载失败</Text>
          <Text className='state-copy'>{error}</Text>
          <View className='retry-button' onClick={loadCatalog}>
            <Text>重试</Text>
          </View>
        </View>
      )}

      {!isLoading && !error && visibleProducts.length === 0 && (
        <View className='state-panel'>
          <Text className='state-title'>暂无商品</Text>
          <Text className='state-copy'>后台上架商品后会自动显示在这里。</Text>
        </View>
      )}

      {!isLoading && !error && visibleProducts.length > 0 && (
        <View className='product-list'>
          {visibleProducts.map((product) => (
            <View className='product-card' key={product.id}>
              <View className='product-cover'>
                {product.coverUrl ? (
                  <Image className='product-image' src={product.coverUrl} mode='aspectFill' />
                ) : (
                  <Text className='product-fallback'>{product.iconText}</Text>
                )}
              </View>
              <View className='product-body'>
                <View className='product-topline'>
                  <Text className='product-category'>{product.categoryName}</Text>
                  <Text className='product-price'>{product.priceText}</Text>
                </View>
                <Text className='product-name'>{product.name}</Text>
                {product.metaText && <Text className='product-meta'>{product.metaText}</Text>}
                {product.description && <Text className='product-desc'>{product.description}</Text>}
                {product.featureList.length > 0 && (
                  <View className='feature-row'>
                    {product.featureList.map((feature) => (
                      <Text className='feature-tag' key={feature}>{feature}</Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
