import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  useLocalSearchParams,
  useRouter,
  useFocusEffect,
  Stack,
} from "expo-router";

import {
  householdMemberLocalRepository,
  householdLocalRepository,
} from "@/src/di/container";

import type { HouseholdMemberLocal } from "@/src/models/householdMember.model";
import type { HouseholdLocal } from "@/src/models/household.model";
import { FEATURES } from "@/src/config/features";
import {
  getSurveyStatusForMember,
  SurveyMemberDisplayStatus,
} from "@/src/utils/getSurveyStatusForMember";

function getSurveyStatusUI(status?: SurveyMemberDisplayStatus) {
  switch (status) {
    case "REVIEW_REQUIRED":
      return {
        label: "Submission needs checking",
        bg: "bg-red-100",
        text: "text-red-700",
        button: "Check submission",
      };
    case "IN_PROGRESS":
      return {
        label: "In Progress",
        bg: "bg-blue-100",
        text: "text-blue-700",
        button: "Continue HH Visit",
      };

    case "READY_TO_SYNC":
      return {
        label: "Saved Locally",
        bg: "bg-yellow-100",
        text: "text-yellow-700",
        button: "Review HH Visit",
      };

    case "SYNCED":
      return {
        label: "Synced",
        bg: "bg-green-100",
        text: "text-green-700",
        button: "Review HH Visit",
      };

    default:
      return {
        label: "Not Started",
        bg: "bg-gray-100",
        text: "text-gray-600",
        button: "Start HH Visit",
      };
  }
}

// Pregnancy helper
function isPregnantMember(value: unknown): boolean {
  return (
    String(value ?? "")
      .trim()
      .toUpperCase() === "Y"
  );
}

export default function MembersListScreen() {
  const router = useRouter();
  const { householdId, mode } = useLocalSearchParams();
  const isSurveyMode = mode === "survey";

  const householdLocalId = typeof householdId === "string" ? householdId : null;

  const [members, setMembers] = useState<HouseholdMemberLocal[]>([]);
  const [household, setHousehold] = useState<HouseholdLocal | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingMember, setCreatingMember] = useState(false);

  const [surveyStatuses, setSurveyStatuses] = useState<
    Record<string, SurveyMemberDisplayStatus>
  >({});

  const loadData = useCallback(async () => {
    if (!householdLocalId) return;

    const hh = await householdLocalRepository.getByLocalId(householdLocalId);

    const list =
      await householdMemberLocalRepository.listByHousehold(householdLocalId);

    // setHousehold(hh);
    // setMembers(list);
    // setLoading(false);
    const statusEntries = await Promise.all(
      list.map(async (member) => {
        const surveyMemberId = member.clientNo || member.localId;

        const status = await getSurveyStatusForMember(surveyMemberId);

        return [member.localId, status] as const;
      }),
    );

    setSurveyStatuses(Object.fromEntries(statusEntries));

    setHousehold(hh);
    setMembers(list);
    setLoading(false);
  }, [householdLocalId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // const handleAddMember = async () => {
  //   if (!householdLocalId || creatingMember) return;

  //   // Household must exist
  //   if (!household) return;

  //   // Rule 1: Lock if household pending
  //   // if (household.syncStatus === "PENDING" && members.length > 0) {
  //   //   Alert.alert(
  //   //     "Household Locked",
  //   //     "Members cannot be modified while this household is waiting for sync.",
  //   //   );
  //   //   return;
  //   // }

  //   // Rule 2: Prevent exceeding household size
  //   // const allowedMembers = household.noofHHMembers ?? 0;
  //   // const currentMembers = members.length;

  //   // if (currentMembers >= allowedMembers) {
  //   //   Alert.alert(
  //   //     "Member Limit Reached",
  //   //     `This household is limited to ${allowedMembers} members.`,
  //   //   );
  //   //   return;
  //   // }
  //   const rawAllowedMembers = household.noofHHMembers;

  //   const allowedMembers =
  //     typeof rawAllowedMembers === "number"
  //       ? rawAllowedMembers
  //       : Number(rawAllowedMembers);

  //   const currentMembers = members.length;

  //   console.log("[ADD_MEMBER_LIMIT_DEBUG]", {
  //     householdLocalId,
  //     householdId: household.householdId,
  //     rawAllowedMembers,
  //     allowedMembers,
  //     currentMembers,
  //     householdSyncStatus: household.syncStatus,
  //   });

  //   // Only apply limit if household member count is valid
  //   if (Number.isFinite(allowedMembers) && allowedMembers > 0) {
  //     if (currentMembers >= allowedMembers) {
  //       Alert.alert(
  //         "Member Limit Reached",
  //         `This household is limited to ${allowedMembers} members.`,
  //       );
  //       return;
  //     }
  //   } else {
  //     console.warn("[ADD_MEMBER_LIMIT_INVALID]", {
  //       householdLocalId,
  //       rawAllowedMembers,
  //       allowedMembers,
  //     });
  //   }

  //   try {
  //     setCreatingMember(true);

  //     const draft =
  //       await householdMemberLocalRepository.createDraftMember(
  //         householdLocalId,
  //       );

  //     router.push(`/households/${householdLocalId}/members/${draft.localId}`);
  //   } finally {
  //     setCreatingMember(false);
  //   }
  // };
  const handleAddMember = async () => {
    if (!householdLocalId || creatingMember) return;

    // Household record must exist locally
    if (!household) {
      Alert.alert(
        "Household Not Found",
        "The household information could not be loaded.",
      );
      return;
    }

    try {
      setCreatingMember(true);

      const draft =
        await householdMemberLocalRepository.createDraftMember(
          householdLocalId,
        );

      router.push(`/households/${householdLocalId}/members/${draft.localId}`);
    } catch (error) {
      console.error("[ADD_MEMBER_FAILED]", error);

      Alert.alert(
        "Unable to Add Member",
        "The member could not be created. Please try again.",
      );
    } finally {
      setCreatingMember(false);
    }
  };

  const handleDelete = (member: HouseholdMemberLocal) => {
    if (member.headHousehold === "Y") {
      Alert.alert(
        "Cannot Delete Head",
        "Assign another head of household before deleting this member.",
      );
      return;
    }
    Alert.alert(
      "Delete Member",
      "Are you sure you want to remove this member?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await householdMemberLocalRepository.softDelete(member.localId);
            loadData();
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: isSurveyMode
              ? "Select member for HH Visit"
              : "Household Members",
          }}
        />
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator />
        </View>
      </>
    );
  }

  if (!householdLocalId) {
    return (
      <>
        <Stack.Screen
          options={{
            title: isSurveyMode
              ? "Select member for HH Visit"
              : "Household Members",
          }}
        />
        <View className="flex-1 justify-center items-center">
          <Text>Invalid household</Text>
        </View>
      </>
    );
  }

  const totalMembers = members.length;
  const syncedMembers = members.filter((m) => m.syncStatus === "SYNCED").length;
  // Finding household pregnancy total
  const pregnantWomenCount = members.filter((member) =>
    isPregnantMember(member.pregnancyStatus),
  ).length;

  // const rawAllowedMembers = household?.noofHHMembers;
  // const allowedMembers = Number(rawAllowedMembers);

  // const hasValidMemberLimit =
  //   Number.isFinite(allowedMembers) && allowedMembers > 0;

  // const canAddMember =
  //   !!household && (!hasValidMemberLimit || totalMembers < allowedMembers);
  const canAddMember = !!household && !isSurveyMode;

  return (
    <>
      <Stack.Screen
        options={{
          title: isSurveyMode
            ? "Select member for HH Visit"
            : "Household Members",
        }}
      />

      <View className="flex-1 bg-gray-50 p-4">
        <Text className="text-xl font-bold">
          {isSurveyMode ? "Select member for HH Visit" : "Household Members"}
        </Text>

        <View className="mt-2 mb-4">
          {totalMembers === 0 ? (
            <Text className="text-gray-400 text-sm">No Members Added</Text>
          ) : (
            <>
              <Text className="text-gray-600 text-sm">
                {totalMembers} / {household?.noofHHMembers ?? "?"} Members
              </Text>

              <Text
                className={`text-xs mt-0.5 ${
                  syncedMembers === totalMembers
                    ? "text-green-600"
                    : syncedMembers === 0
                      ? "text-red-600"
                      : "text-yellow-600"
                }`}
              >
                {syncedMembers} / {totalMembers} Members Synced
              </Text>
              {pregnantWomenCount > 0 && (
                <View className="mt-3 flex-row items-center justify-between rounded-lg border border-pink-200 bg-pink-50 px-3 py-2">
                  <Text className="text-sm font-medium text-pink-700">
                    Pregnant women / गर्भवती महिला
                  </Text>

                  <Text className="text-base font-bold text-pink-700">
                    {pregnantWomenCount}
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        <FlatList
          data={members}
          keyExtractor={(item) => item.localId}
          ListEmptyComponent={
            <Text className="text-gray-500">No members added yet.</Text>
          }
          renderItem={({ item }) => {
            const surveyStatus = surveyStatuses[item.localId];

            const surveyUI = getSurveyStatusUI(surveyStatus);
            const isPregnant = isPregnantMember(item.pregnancyStatus);

            return (
              <View className="bg-white p-4 rounded-xl mb-3 shadow-sm">
                {/* TOP ROW */}
                <View className="flex-row justify-between items-start">
                  <View className="flex-1">
                    <Pressable
                      disabled={isSurveyMode}
                      onPress={() =>
                        router.push(
                          `/households/${householdLocalId}/members/${item.localId}`,
                        )
                      }
                    >
                      <Text className="font-semibold text-lg">
                        {item.firstName ?? "Unnamed Member"}
                      </Text>

                      {item.headHousehold === "Y" && (
                        <Text className="text-green-600 text-sm">
                          Head of Household
                        </Text>
                      )}

                      {isPregnant && (
                        <View className="self-start mt-1 rounded-full border border-pink-200 bg-pink-50 px-3 py-1">
                          <Text className="text-xs font-semibold text-pink-500">
                            Pregnant / गर्भवती
                          </Text>
                        </View>
                      )}

                      <View
                        className={`px-2 py-1 rounded-full self-start mt-1 ${
                          item.syncStatus === "SYNCED"
                            ? "bg-green-100"
                            : item.syncStatus === "PENDING"
                              ? "bg-yellow-100"
                              : item.syncStatus === "FAILED"
                                ? "bg-red-100"
                                : "bg-gray-100"
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            item.syncStatus === "SYNCED"
                              ? "text-green-700"
                              : item.syncStatus === "PENDING"
                                ? "text-yellow-700"
                                : item.syncStatus === "FAILED"
                                  ? "text-red-700"
                                  : "text-gray-600"
                          }`}
                        >
                          {item.syncStatus}
                        </Text>
                      </View>
                    </Pressable>
                  </View>

                  {!isSurveyMode && household?.syncStatus !== "SYNCED" && (
                    <Pressable
                      disabled={isSurveyMode}
                      onPress={() =>
                        Alert.alert("Member Options", "", [
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => handleDelete(item),
                          },
                          {
                            text: "Cancel",
                            style: "cancel",
                          },
                        ])
                      }
                      className="px-2 py-1"
                    >
                      <Text style={{ fontSize: 18 }}>⋮</Text>
                    </Pressable>
                  )}
                </View>

                {/* Survey status */}
                <View className="mt-3">
                  <Text className="text-xs text-gray-500">HH Visit Status</Text>

                  <View
                    className={`self-start mt-1 rounded-full px-3 py-1 ${surveyUI.bg}`}
                  >
                    <Text className={`text-xs font-medium ${surveyUI.text}`}>
                      {surveyUI.label}
                    </Text>
                  </View>
                </View>

                {/* 🔥 NEW ACTION BUTTONS */}
                <View className="flex-row mt-3 gap-2">
                  {/* Edit Button */}
                  {!isSurveyMode && (
                    <Pressable
                      onPress={() =>
                        router.push(
                          `/households/${householdLocalId}/members/${item.localId}`,
                        )
                      }
                      className="flex-1 py-2 bg-gray-200 rounded-lg"
                    >
                      <Text className="text-center text-sm">Edit</Text>
                    </Pressable>
                  )}

                  {/* Survey Button */}
                  {isSurveyMode &&
                    (FEATURES.SURVEY_ENABLED ? (
                      <Pressable
                        onPress={() =>
                          surveyStatus === "REVIEW_REQUIRED"
                          ? Alert.alert("Submission needs checking", "An earlier upload may have reached the server. Ask support to verify it before retrying. Your answers remain saved on this phone.")
                          : router.push({
                            pathname: "/(app)/survey",
                            params: {
                              memberId: item.localId,
                              householdId: householdLocalId,
                              surveyType: "client",
                            },
                          })
                        }
                        className="flex-1 py-2 bg-purple-600 rounded-lg"
                      >
                        <Text className="text-white text-center text-sm">
                          {/* Survey */}
                          {surveyUI.button}
                        </Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={() => alert("HH Visit feature coming soon")}
                        className="flex-1 py-2 bg-gray-400 rounded-lg"
                      >
                        <Text className="text-white text-center text-sm">
                          {/* Survey */}
                          {surveyUI.button}
                        </Text>
                      </Pressable>
                    ))}
                </View>
              </View>
            );
          }}
        />

        {/* {!isSurveyMode && household?.syncStatus !== "SYNCED" && (
          <Pressable
            onPress={handleAddMember}
            className="bg-blue-600 p-4 rounded-xl mt-4"
          >
            <Text className="text-white text-center font-semibold">
              + Add Member
            </Text>
          </Pressable>
        )} */}

        {canAddMember && (
          <Pressable
            onPress={handleAddMember}
            disabled={creatingMember}
            className={`p-4 rounded-xl mt-4 ${
              creatingMember ? "bg-blue-300" : "bg-blue-600"
            }`}
          >
            <Text className="text-white text-center font-semibold">
              {creatingMember ? "Creating Member..." : "+ Add Member"}
            </Text>
          </Pressable>
        )}
      </View>
    </>
  );
}
