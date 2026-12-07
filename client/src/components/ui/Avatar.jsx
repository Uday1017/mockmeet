// Name-based avatar: the same name always gets the same soft tint.
const TINTS = 8;

const hashName = (name = "") => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h % TINTS;
};

const initialsOf = (name = "", single = false) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1 || single) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const Avatar = ({ name, src, size = 40, className = "", ring = false }) => {
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) };
  const ringClass = ring ? "ring-2 ring-surface" : "";

  if (src) {
    return (
      <img
        src={src}
        alt={name || ""}
        style={style}
        className={`rounded-full object-cover shrink-0 ${ringClass} ${className}`}
      />
    );
  }

  return (
    <span
      style={style}
      aria-hidden="true"
      className={`av-${hashName(name)} rounded-full shrink-0 inline-flex items-center justify-center font-semibold tracking-tight select-none ${ringClass} ${className}`}
    >
      {initialsOf(name, size < 32)}
    </span>
  );
};

export const AvatarStack = ({ people = [], max = 4, size = 28 }) => {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((p, i) => (
        <Avatar key={p?._id || i} name={p?.name} src={p?.avatar} size={size} ring />
      ))}
      {extra > 0 && (
        <span
          style={{ width: size, height: size }}
          className="rounded-full ring-2 ring-surface bg-muted text-ink-muted text-[11px] font-semibold inline-flex items-center justify-center"
        >
          +{extra}
        </span>
      )}
    </div>
  );
};

export default Avatar;
