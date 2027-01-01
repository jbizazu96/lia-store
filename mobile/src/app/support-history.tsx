import {ActivityIndicator, FlatList, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {SupportCard} from "@/components/SupportCard";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useSupportConversations} from "@/hooks/useSupportConversations";
import {colors, GUTTER} from "@/theme";

/* The questions LIA has finished, to read again. */
export default function SupportHistoryScreen() {
  const {status, user} = useAuth();
  return (
    <View style={styles.screen}>
      <TopBar title="Support history"/>
      {status === "ready" && user
        ? <History key={user.uid}/>
        : <SignInPrompt message="Sign in to see your questions."/>}
    </View>
  );
}

function History() {
  const insets = useSafeAreaInsets();
  const {conversations, failed, hasMore, loadMore, reload} = useSupportConversations("history");
  if (!conversations) {
    return failed
      ? <PageState message="We couldn't load your support history." onRetry={() => void reload()}/>
      : <PageState/>;
  }
  return (
    <FlatList
      data={conversations}
      keyExtractor={({id}) => id}
      renderItem={({item}) => <SupportCard conversation={item}/>}
      contentContainerStyle={{paddingHorizontal: GUTTER, paddingTop: 6, paddingBottom: insets.bottom + 24}}
      onEndReached={() => void loadMore()}
      ListEmptyComponent={<PageState icon="history" message="Nothing here yet. Questions move here once LIA marks them as done."/>}
      ListFooterComponent={hasMore ? <ActivityIndicator color={colors.primary}/> : undefined}
    />
  );
}

const styles = StyleSheet.create({screen: {flex: 1, backgroundColor: colors.surface}});
