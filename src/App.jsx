
import { useState } from 'react';
import './assets/css/App.css'
import Leftbar from './features/sidebar/leftbar/Leftbar';
import CanvasEditor from './features/canvas/CanvasEditor';
import Rightbar from './features/sidebar/rightbar/Rightbar';

function App() {
  const [activeCanvas, setActiveCanvas] = useState(null);

  return (
      <div className="editor-app-shell">
        <Leftbar canvas={activeCanvas} />
        <CanvasEditor onActiveCanvasChange={setActiveCanvas} />
        <div className="app-theme-toggle">
        </div>
        <Rightbar />
      </div>
  )
}

export default App
