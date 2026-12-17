import Image from 'next/image'
import Link from 'next/link'
import type { PageBlock } from 'notion-types'
import { getBlockTitle } from 'notion-utils'
import { useEffect, useState } from 'react'
import { NotionContextProvider, Search, useNotionContext } from 'react-notion-x'
import { Collection } from 'react-notion-x/third-party/collection'

import type { BlogContent } from '@/lib/blog-home'
import { github } from '@/lib/config'
import { GitHubIcon } from '@/lib/icons/github'
import { MoonIcon } from '@/lib/icons/moon'
import { SunIcon } from '@/lib/icons/sun'
import { useDarkMode } from '@/lib/use-dark-mode'

import styles from './BlogHome.module.css'
import { Terrain } from './Terrain'

const dateFormat = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  timeZone: 'UTC'
})

function Brand() {
  return (
    <a className={styles.brand} href='/' aria-label='Mintbeer home'>
      <svg viewBox='0 0 36 36' width='34' height='34' aria-hidden='true'>
        <path fill='#17a27c' d='M2 10 11 5 18 9 25 5 34 10 18 19Z' />
        <path fill='#087459' d='M2 13 16.7 21.3V34l-6-3.5v-7L8 22v7l-6-3.5Z' />
        <path fill='#39c99a' d='m34 13-14.7 8.3V34l6-3.5v-7L28 22v7l6-3.5Z' />
      </svg>
      Mintbeer
    </a>
  )
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      width='18'
      height='18'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
      strokeWidth='1.75'
      aria-hidden='true'
    >
      <path d={path} />
    </svg>
  )
}
const arrow = 'M5 19 19 5 M6 5H19V18'

function SiteSearch({ root }: { root: PageBlock }) {
  const ctx = useNotionContext()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return (
    <NotionContextProvider
      {...ctx}
      isShowingSearch={open}
      onHideSearch={() => setOpen(false)}
    >
      <button
        className={styles.search}
        type='button'
        aria-label='Search site'
        onClick={() => setOpen(true)}
      >
        <Icon path='M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5' />
        <span>Search</span>
      </button>
      <Search block={root} title={null} />
    </NotionContextProvider>
  )
}

function Cover({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={styles.cover} aria-hidden='true'>
      {src && !failed ? (
        <Image
          src={src}
          alt=''
          fill
          sizes='(max-width: 720px) 100px, 154px'
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon path='M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16' />
      )}
    </span>
  )
}

function ArticleList({ posts }: { posts: BlogContent['posts'] }) {
  const { mapPageUrl, mapImageUrl } = useNotionContext()
  const [selected, select] = useState('')
  const categories = ['', ...new Set(posts.map((p) => p.category))].map(
    (name) => ({
      name,
      count: name
        ? posts.filter((post) => post.category === name).length
        : posts.length
    })
  )
  const [recent, setRecent] = useState(true)
  const sorted = posts
    .filter((post) => !selected || post.category === selected)
    .sort((a, b) => (recent ? b.created - a.created : a.created - b.created))
  return (
    <section className={styles.section} id='articles'>
      <div className={styles.bar}>
        <h2>Articles</h2>
        <button type='button' onClick={() => setRecent(!recent)}>
          <Icon
            path={
              recent
                ? 'M4 6h10M4 11h7M4 16h4M17 5v14m-4-4 4 4 4-4'
                : 'M4 16h10M4 11h7M4 6h4M17 19V5m-4 4 4-4 4 4'
            }
          />
          {recent ? 'Newest first' : 'Oldest first'}
        </button>
      </div>
      <div
        className={styles.filters}
        role='group'
        aria-label='Filter articles by topic'
      >
        {categories.map(({ name: category, count }) => (
          <button
            type='button'
            key={category}
            aria-pressed={category === selected}
            onClick={() => select(category)}
          >
            {category || 'All'} <span>{count}</span>
          </button>
        ))}
      </div>
      <select
        aria-label='Filter articles by topic'
        className={styles.select}
        value={selected}
        onChange={(event) => select(event.target.value)}
      >
        {categories.map(({ name: category, count }) => (
          <option key={category} value={category}>
            {category || 'All topics'} ({count})
          </option>
        ))}
      </select>
      <ul className={styles.list} aria-live='polite'>
        {sorted.map((post) => (
          <li key={post.id}>
            <Link href={mapPageUrl(post.id)} prefetch={false}>
              <Cover
                src={mapImageUrl(post.page.format?.page_cover, post.page)}
              />
              <span className={styles.copy}>
                <span className={styles.meta}>
                  <time dateTime={new Date(post.created).toISOString()}>
                    {dateFormat.format(post.created)}
                  </time>
                  <span className={styles.tag}>{post.topic}</span>
                </span>
                <span className={styles.postTitle}>{post.title}</span>
              </span>
              <Icon path={arrow} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function BlogHome({
  root,
  content
}: {
  root: PageBlock
  content: BlogContent
}) {
  const ctx = useNotionContext()
  const { isDarkMode, toggleDarkMode } = useDarkMode()
  const { resources, projects, posts, links, notes } = content
  const email = links.find((l) => l.href.startsWith('mailto:'))
  return (
    <div id='top' className={'notion-frame ' + styles.home}>
      <div className='notion-viewport' />
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Brand />
          <nav aria-label='Main'>
            <a href='#articles'>Articles</a>
            <a href='#projects'>Projects</a>
            {!!resources.length && <a href='#resources'>Resources</a>}
          </nav>
          <div className={styles.actions}>
            {ctx.searchNotion && <SiteSearch root={root} />}
            <button
              type='button'
              onClick={toggleDarkMode}
              aria-label={
                isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'
              }
            >
              {isDarkMode ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </header>
      <main className={styles.wrap}>
        <section className={styles.hero}>
          <div>
            <div className={styles.role}>Senior Unreal Programmer</div>
            <h1>
              Hi, I’m Mintbeer<span>.</span>
            </h1>
            <p>
              I write about Unreal Engine internals, C++, and rendering. I’m
              currently building a remote pipeline that automatically optimizes
              assets for mobile rendering.
            </p>
            <div className={styles.social}>
              {github && (
                <a href={'https://github.com/' + github}>
                  <GitHubIcon />
                  GitHub
                </a>
              )}
              {email && (
                <a href={email.href}>
                  <Icon path='M3 5h18v14H3z M3 6l9 7 9-7' />
                  Email
                </a>
              )}
              <a href='/feed'>
                <Icon path='M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10M6 18a1 1 0 1 1-2 0 1 1 0 1 1 2 0' />
                RSS
              </a>
            </div>
          </div>
          <Terrain dark={isDarkMode} />
        </section>
        <ArticleList posts={posts} />
        <section className={styles.section} id='projects'>
          <h2>Projects</h2>
          <div className={'notion index-page ' + styles.projects}>
            <Collection block={projects} ctx={ctx} />
          </div>
          <div className={styles.notes}>
            {notes.map((group) => (
              <details key={group.heading}>
                <summary>{group.heading}</summary>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
        {!!resources.length && (
          <section className={styles.section} id='resources'>
            <h2>Resources</h2>
            <div className={styles.resources}>
              {resources.map((page) => (
                <Link
                  key={page.id}
                  href={ctx.mapPageUrl(page.id)}
                  prefetch={false}
                >
                  {getBlockTitle(page, ctx.recordMap)} <Icon path={arrow} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className={styles.wrap}>
        <span>© Mintbeer</span>
        {links
          .filter((link) => link !== email)
          .map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        <a href='#top'>Back to top ↑</a>
      </footer>
    </div>
  )
}
