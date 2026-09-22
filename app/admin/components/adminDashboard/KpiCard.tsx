import AnimatedNumber from "./AnimatedNumber";

type SubMetric = {
  label: string;
  rawValue: number;
  formatter?: (val: number) => string;
  isInteger?: boolean;
  color: string;
};

type KpiCardProps = {
  label: string;
  rawValue: number;
  formatter?: (val: number) => string;
  isInteger?: boolean;
  helper: string;
  color: string;
  subMetrics?: SubMetric[];
};

export default function KpiCard({
  label,
  rawValue,
  formatter,
  isInteger = false,
  helper,
  color,
  subMetrics,
}: KpiCardProps) {
  return (
    <div
      className="admin-kpi-card"
      style={{
        background: "var(--admin-surface)",
        border: "1px solid var(--admin-border)",
        borderRadius: 18,
        padding: 18,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
        minHeight: 138,
      }}
    >
      <div>
        {/* Label, with the category mark beside it rather than colouring the text */}
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: color, flexShrink: 0 }} />
          <p
            style={{
              margin: 0,
              color: "var(--admin-text-secondary)",
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: ".14em",
              textTransform: "uppercase",
            }}
          >
            {label}
          </p>
        </div>

        {/* Proportional figures — tabular-nums would make a large value look loose */}
        <p
          style={{
            margin: "10px 0 0",
            color: "var(--admin-text)",
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: "-.035em",
            lineHeight: 1.05,
          }}
        >
          <AnimatedNumber value={rawValue} formatter={formatter} isInteger={isInteger} />
        </p>
      </div>

      {subMetrics && subMetrics.length > 0 ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px 14px",
            paddingTop: 12,
            borderTop: "1px solid var(--admin-border)",
          }}
        >
          {subMetrics.map((item) => (
            <span
              key={item.label}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "var(--admin-text-secondary)",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: 999, background: item.color }} />
              {item.label}
              <strong style={{ color: "var(--admin-text)", fontWeight: 700 }}>
                <AnimatedNumber
                  value={item.rawValue}
                  formatter={item.formatter}
                  isInteger={item.isInteger}
                />
              </strong>
            </span>
          ))}
        </div>
      ) : (
        <p
          style={{
            margin: 0,
            paddingTop: 12,
            borderTop: "1px solid var(--admin-border)",
            color: "var(--admin-text-muted)",
            fontSize: 11,
            fontWeight: 500,
          }}
        >
          {helper}
        </p>
      )}
    </div>
  );
}
