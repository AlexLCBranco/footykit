// FK-82: what the League view's standings outline after a competition icon's click (the match's two rows, or its
// tie). A context, so the table, UCL and cup pages read it without a prop through every layer; unset everywhere else.
import { createContext, useContext } from 'react';
import type { LvMark } from '../data/compContext';

export const MarkContext = createContext<LvMark | undefined>(undefined);
export const useLvMark = () => useContext(MarkContext);
