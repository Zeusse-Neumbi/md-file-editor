import type { ReactNode } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";

interface SplitPaneProps {
  left: ReactNode;
  right: ReactNode;
  defaultLeftSize?: number;
  minLeftSize?: number;
  minRightSize?: number;
}

export function SplitPane({
  left,
  right,
  defaultLeftSize = 50,
  minLeftSize = 20,
  minRightSize = 20,
}: SplitPaneProps) {
  return (
    <Group orientation="horizontal" className="flex-1 overflow-hidden bg-canvas">
      <Panel defaultSize={defaultLeftSize} minSize={minLeftSize}>
        {left}
      </Panel>
      <Separator className="relative w-px cursor-col-resize bg-subtle transition-colors after:absolute after:inset-y-0 after:-left-1 after:-right-1 after:content-[''] hover:bg-accent focus-visible:bg-accent" />
      <Panel defaultSize={100 - defaultLeftSize} minSize={minRightSize}>
        {right}
      </Panel>
    </Group>
  );
}
