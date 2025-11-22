import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import CLayout from './components/CLayout';

import ModuleViewer from './pages/c/ModuleViewer';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/c/modules/:moduleId" element={<CLayout><ModuleViewer /></CLayout>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
