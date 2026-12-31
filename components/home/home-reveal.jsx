import {
  Reveal,
  RevealProvider,
  resolveRevealStart,
} from '../shared/reveal.jsx';

export { resolveRevealStart };

export function HomeReveal(props) {
  return <Reveal {...props} />;
}

export function HomeRevealProvider({ children, phase, revealKey }) {
  return (
    <RevealProvider phase={phase} revealKey={revealKey}>
      {children}
    </RevealProvider>
  );
}
