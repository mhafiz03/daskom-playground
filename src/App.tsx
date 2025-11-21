import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import CLayout from './components/CLayout';

// Import module pages
import HelloWorld from './pages/c/modules/hello-world';
import DataTypes from './pages/c/modules/data-types';
import IfElse from './pages/c/modules/if-else';
import WhileForLoops from './pages/c/modules/while-for-loops';
import FunctionsProcedures from './pages/c/modules/functions-procedures';
import Arrays from './pages/c/modules/arrays';
import Searching from './pages/c/modules/searching';
import RecursiveFunctions from './pages/c/modules/recursive-functions';
import FileHandling from './pages/c/modules/file-handling';
import Pointers from './pages/c/modules/pointers';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/c/modules/hello-world" element={<CLayout><HelloWorld /></CLayout>} />
      <Route path="/c/modules/data-types" element={<CLayout><DataTypes /></CLayout>} />
      <Route path="/c/modules/if-else" element={<CLayout><IfElse /></CLayout>} />
      <Route path="/c/modules/while-for-loops" element={<CLayout><WhileForLoops /></CLayout>} />
      <Route path="/c/modules/functions-procedures" element={<CLayout><FunctionsProcedures /></CLayout>} />
      <Route path="/c/modules/arrays" element={<CLayout><Arrays /></CLayout>} />
      <Route path="/c/modules/searching" element={<CLayout><Searching /></CLayout>} />
      <Route path="/c/modules/recursive-functions" element={<CLayout><RecursiveFunctions /></CLayout>} />
      <Route path="/c/modules/file-handling" element={<CLayout><FileHandling /></CLayout>} />
      <Route path="/c/modules/pointers" element={<CLayout><Pointers /></CLayout>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
