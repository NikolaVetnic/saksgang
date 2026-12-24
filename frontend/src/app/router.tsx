import { createBrowserRouter, type RouteObject } from 'react-router'
import { ApplicationPage } from '../features/grant-applications/ApplicationPage.tsx'
import { CaseDetailsPage } from '../features/grant-applications/CaseDetailsPage.tsx'
import { CaseListPage } from '../features/grant-applications/CaseListPage.tsx'
import { HomePage } from './HomePage.tsx'
import { Layout } from './Layout.tsx'
import { NotFoundPage } from './NotFoundPage.tsx'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'soknad', element: <ApplicationPage /> },
      { path: 'saker', element: <CaseListPage /> },
      { path: 'saker/:id', element: <CaseDetailsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
