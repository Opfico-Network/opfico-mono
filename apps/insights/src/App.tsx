import { Navigate, Route, Routes } from 'react-router-dom';
import { InsightsLayout } from './components/InsightsLayout';
import { ArticlePage } from './pages/ArticlePage';
import { InsightsCategoryPage, InsightsHomePage } from './pages/InsightsHomePage';

export default function App() {
  return (
    <Routes>
      <Route element={<InsightsLayout />}>
        <Route index element={<InsightsHomePage />} />
        <Route path="category/:category" element={<InsightsCategoryPage />} />
        <Route path="article/:slug" element={<ArticlePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
