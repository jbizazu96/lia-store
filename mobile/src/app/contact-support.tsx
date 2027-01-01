import {useLocalSearchParams, useRouter} from "expo-router";
import {useState} from "react";
import {FlatList, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {FloatingBar} from "@/components/FloatingBar";
import {HistoryButton} from "@/components/HistoryButton";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {SupportCard} from "@/components/SupportCard";
import {SupportForm} from "@/components/SupportForm";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSupportConversations} from "@/hooks/useSupportConversations";
import {colors, GUTTER, type} from "@/theme";

export default function ContactSupportScreen() {
  const {status, user, profile} = useAuth();
  const ready = status === "ready" && user;
  return (
    <View style={styles.screen}>
      <TopBar title="LIA Support" right={ready ? <HistoryButton/> : undefined}/>
      {ready
        ? <OpenQuestions key={user.uid} email={profile?.email ?? ""}/>
        : <SignInPrompt message="Sign in so we know who is asking."/>}
    </View>
  );
}

/* What LIA didn't finish yet. Without any, a new question. */
function OpenQuestions({email}: {email: string}) {
  const router = useRouter();
  const {ask} = useLocalSearchParams<{ask?: string}>();
  const [asking, setAsking] = useState(ask === "1");
  const [barHeight, setBarHeight] = useState(0);
  const {conversations, failed, loadMore, reload} = useSupportConversations("open");

  const sent = (id: string) => {
    setAsking(false);
    router.push({pathname: "/support-chat/[id]", params: {id}});
  };

  if (asking || conversations?.length === 0) {
    return <SupportForm email={email} onSent={sent} onCancel={conversations?.length ? () => setAsking(false) : undefined}/>;
  }
  if (!conversations) {
    return failed
      ? <PageState message="We couldn't load your questions." onRetry={() => void reload()}/>
      : <PageState/>;
  }
  return (
    <View style={styles.screen}>
      <FlatList
        data={conversations}
        keyExtractor={({id}) => id}
        renderItem={({item}) => <SupportCard conversation={item}/>}
        contentContainerStyle={{paddingHorizontal: GUTTER, paddingBottom: barHeight + 20}}
        ListHeaderComponent={<Text accessibilityRole="header" style={styles.heading}>Your open questions</Text>}
        onEndReached={() => void loadMore()}
      />
      <FloatingBar onHeight={setBarHeight}>
        <Button title="New question" onPress={() => setAsking(true)}/>
      </FloatingBar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  heading: {...type.heading, paddingTop: 8, paddingBottom: 12},
});
