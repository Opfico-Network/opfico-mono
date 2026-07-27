import { Navigate, Route, Routes } from 'react-router-dom';
import { DocsLayout } from './components/DocsLayout';
import { DocArticlePage } from './pages/DocArticlePage';
import { DocsHomePage } from './pages/DocsHomePage';

export default function App() {
  return (
    <Routes>
      <Route element={<DocsLayout />}>
        <Route index element={<DocsHomePage />} />
        <Route path=":section/:slug" element={<DocArticlePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
