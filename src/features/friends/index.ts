/**
 * The friends feature's public API: the page, and the two stores behind it —
 * who your friends are, and the invite you sent.
 */
export { FriendsScreen } from "./components/friends-screen";

export { addFriend, isFriend, readFriends, removeFriend, resetFriends, toggleFriend, useFriends, type FriendsSnapshot } from "./state/friends-store";

export { inviteCoins, inviteLink, isAnswered, noteInviteSent, useInvites, welcomeFriend, type Invites } from "./state/referral-store";
