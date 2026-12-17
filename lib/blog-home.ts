import type { ExtendedRecordMap, PageBlock } from 'notion-types'
import {
  getBlockCollectionId,
  getBlockTitle,
  getBlockValue,
  getPageProperty
} from 'notion-utils'

// Bind the two public views by ID so renaming or reordering them is safe.
const articlesId = '9238223c-49e2-4b59-bcad-90fae1797720'
const projectsId = '419145ba-2327-4bd6-a00b-efd969015bd9'

export function getBlogHome(root: PageBlock, map: ExtendedRecordMap) {
  const children = (root.content ?? [])
    .map((id) => getBlockValue(map.block[id]))
    .filter((b) => !!b)
  const views = children.filter((b) => b.type === 'collection_view')
  const articles = views.find(
    (view) => getBlockCollectionId(view, map) === articlesId
  )
  const projects = views.find(
    (view) => getBlockCollectionId(view, map) === projectsId
  )
  const view = articles?.view_ids[0]
  const query = view && map.collection_query?.[articlesId]?.[view]
  if (!query || !projects) return
  const ids = query.collection_group_results?.blockIds ?? query.blockIds
  if (!ids?.length || query.collection_group_results?.hasMore) return

  const posts = ids.flatMap((id) => {
    const page = getBlockValue(map.block[id])
    if (!page || page.type !== 'page' || !page.alive) return []
    const title = getBlockTitle(page, map).trim()
    const tags = getPageProperty<string[]>('Tags', page, map)
    const topic = /SIMD/i.test(title)
      ? 'Performance'
      : /shader/i.test(title)
        ? 'Rendering'
        : /AssetType/i.test(title)
          ? 'Editor'
          : tags?.[0] || 'Unreal Engine'
    return [
      {
        id,
        title: title.replace(/^Unreal Engine - /, '').replace(/\.$/, ''),
        topic,
        category: topic === 'Editor' ? 'Unreal Engine' : topic,
        page,
        created: page.created_time
      }
    ]
  })
  if (!posts.length) return

  const resources = children.filter((b) => b.type === 'page')
  const notes: { heading: string; items: string[] }[] = []
  const links: { label: string; href: string }[] = []
  for (const child of children) {
    if (child.type === 'sub_sub_header') {
      notes.push({ heading: getBlockTitle(child, map), items: [] })
    } else if (child.type === 'bulleted_list') {
      notes.at(-1)?.items.push(getBlockTitle(child, map))
    } else if (child.type === 'text') {
      for (const [label, marks] of child.properties?.title ?? []) {
        for (const mark of marks ?? []) {
          if (mark[0] !== 'a' || !/^(https:\/\/|mailto:)/.test(mark[1]))
            continue
          const href = mark[1]
          links.push({
            label: href.startsWith('mailto:')
              ? 'Email'
              : href.includes('bilibili.com')
                ? 'Bilibili'
                : href.includes('zhihu.com')
                  ? 'Zhihu'
                  : label,
            href
          })
        }
      }
    }
  }
  return {
    posts,
    projects,
    resources,
    notes: notes.filter((group) => group.items.length),
    links
  }
}

export type BlogContent = NonNullable<ReturnType<typeof getBlogHome>>
