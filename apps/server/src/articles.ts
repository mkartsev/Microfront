import type { Express } from 'express'

export type ArticleSummary = {
  id: string
  title: string
  excerpt: string
}

export type ArticleDetail = ArticleSummary & {
  body: string
}

export const ARTICLES: ArticleDetail[] = [
  {
    id: '1',
    title: 'Введение в module federation',
    excerpt: 'Как собирать хост и ремоуты, общие зависимости и точки входа.',
    body:
      'Module Federation позволяет подгружать отдельные бандлы приложений во время выполнения. ' +
      'Хост объявляет remotes, ремоут экспонирует модули — например точку входа с mount().'
  },
  {
    id: '2',
    title: 'Согласование роутинга с хостом',
    excerpt: 'База приложения, подпуть и навигация наружу через колбэк хоста.',
    body:
      'Роутер ремоута использует базу из createWebHistory(base), а полный URL на хосте совпадает с ' +
      'префиксом приложения. Навигация «наружу» идёт через hostNavigate, чтобы строка браузера оставалась единой.'
  },
  {
    id: '3',
    title: 'Общий слой core и авторизация',
    excerpt: 'Сессия, токен и Pinia между приложениями в одной сборке.',
    body: 'Пакет core шарится как singleton: авторизация и типы доступны и хосту, и ремоуту без дублирования логики.'
  }
]

export function registerArticlesRoutes(app: Express) {
  app.get('/remote/articles', (_req, res) => {
    const list: ArticleSummary[] = ARTICLES.map(({ id, title, excerpt }) => ({
      id,
      title,
      excerpt
    }))
    res.json(list)
  })

  app.get('/remote/articles/:id', (req, res) => {
    const article = ARTICLES.find((a) => a.id === req.params.id)
    if (!article) {
      res.status(404).json({ message: 'Статья не найдена' })
      return
    }
    res.json(article)
  })
}
