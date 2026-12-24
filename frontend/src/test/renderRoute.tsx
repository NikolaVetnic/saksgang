import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../app/router.tsx'
import { createStore } from '../app/store.ts'

/** Renders the whole app at the given path, with an empty cache. */
export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(
    <Provider store={createStore()}>
      <RouterProvider router={router} />
    </Provider>,
  )
  return { ...view, router }
}
