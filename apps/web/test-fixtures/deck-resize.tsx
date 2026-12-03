import React from 'react';import {createRoot} from 'react-dom/client';
import TcgDeckBuilder from '../src/components/TcgDeckBuilder';
import '../src/styles.css';
createRoot(document.getElementById('root')!).render(<TcgDeckBuilder onClose={()=>{}} onLoadOnTable={()=>{}} snapMerged={false} onSnapMerged={()=>{}} mergeHoverMs={200} onMergeHoverMs={()=>{}}/>);
