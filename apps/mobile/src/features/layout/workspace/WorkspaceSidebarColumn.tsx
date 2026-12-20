import { useMessages } from "gt-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDeviceType } from "../../../native/native-layout-metrics";
import { StandaloneStack } from "../nested-stacks";
import { pageRoute } from "../route-options";
import { getCompactBrandHeaderOptions } from "./brand-header-options";
import { WORKSPACE_DOCK } from "./workspace-tabs-state";
import { WorkspaceTabDock } from "./WorkspaceTabDock";

/** The iOS sidebar column hosts its own stack so it gets a native bar with the brand title. */
export function WorkspaceSidebarColumn(props: {
  readonly width: number;
  readonly children: ReactNode;
}) {
  const m = useMessages();
  const hasDock = useDeviceType() === "pad";
  const insets = useSafeAreaInsets();
  const options = {
    ...pageRoute(),
    ...getCompactBrandHeaderOptions({ fontSize: 18, fontWeight: "800" }, m),
  };
  return (
    <View
      testID="thread-navigation-sidebar"
      className="flex-1 border-border bg-drawer"
      style={{
        borderRightWidth: StyleSheet.hairlineWidth,
        width: props.width,
        paddingBottom: hasDock
          ? insets.bottom + WORKSPACE_DOCK.height + WORKSPACE_DOCK.bottomGap
          : 0,
      }}
    >
      <StandaloneStack surface="sidebar" options={options}>
        {props.children}
      </StandaloneStack>
      {hasDock ? <WorkspaceTabDock placement="column" /> : null}
    </View>
  );
}
