export const Errors = ({ errs }) => {
  const list = Object.values(errs).filter(Boolean);
  return list.length ? <div className="err" role="alert">{list.map((m) => <div key={m}>{m}</div>)}</div> : null;
};
export const Cta = ({ children, disabled }) => <button className="cta" disabled={disabled}>{children} <i>→</i></button>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const Ic = ({ children }) => <span className="ic"><svg viewBox="0 0 24 24">{children}</svg></span>;
