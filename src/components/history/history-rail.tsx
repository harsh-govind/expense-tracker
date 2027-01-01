import type { HistoryRowProps } from "@/types/history/history.types";

const APP_LANE = 9;

const CONNECTED_LANE = 27;

const DOT = 28;

const HEIGHT = 64;

export function HistoryRail({
  event,
  isLaneStart,
  isLaneEnd,
}: HistoryRowProps) {
  const { isConnected, area } = event;
  const lane = isConnected ? CONNECTED_LANE : APP_LANE;
  const color = isConnected ? "var(--series-2)" : "var(--series-1)";

  return (
    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-9">
      <span
        style={{ left: APP_LANE - 1 }}
        className="absolute inset-y-0 w-0.5 bg-border"
      />
      {isConnected && !isLaneStart ? (
        <span
          style={{ left: CONNECTED_LANE - 1, top: DOT }}
          className="absolute bottom-0 w-0.5 bg-series-2"
        />
      ) : null}
      <svg
        width="36"
        height={HEIGHT}
        viewBox={`0 0 36 ${HEIGHT}`}
        fill="none"
        strokeWidth="2"
        className="absolute top-0 left-0"
      >
        {isConnected ? (
          <>
            <path
              stroke={color}
              d={
                isLaneEnd
                  ? `M${CONNECTED_LANE} ${DOT}C${CONNECTED_LANE} 10 ${APP_LANE} 18 ${APP_LANE} 0`
                  : `M${CONNECTED_LANE} ${DOT}V0`
              }
            />
            {isLaneStart ? (
              <path
                stroke={color}
                d={`M${CONNECTED_LANE} ${DOT}C${CONNECTED_LANE} 48 ${APP_LANE} 42 ${APP_LANE} ${HEIGHT}`}
              />
            ) : null}
          </>
        ) : null}
        <circle
          cx={lane}
          cy={DOT}
          r="5"
          stroke={area === "ACCESS" ? color : "var(--surface)"}
          fill={area === "ACCESS" ? "var(--surface)" : color}
        />
      </svg>
    </span>
  );
}
