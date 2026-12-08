import { tr } from '../data/tr';
import { IconCube } from '../components/ui/Icons';

export function WebGLMissing() {
  return (
    <div className="webgl-missing">
      <div className="card" style={{ padding: 32, maxWidth: 520, textAlign: 'center' }}>
        <IconCube width={56} height={56} style={{ color: 'var(--accent)' }} />
        <h2 style={{ margin: '12px 0' }}>{tr.webgl.title}</h2>
        <p className="hint" style={{ fontSize: 'var(--text-m)', lineHeight: 1.5 }}>{tr.webgl.text}</p>
      </div>
    </div>
  );
}
