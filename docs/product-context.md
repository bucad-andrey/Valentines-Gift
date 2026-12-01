# Product context

Valentine’s Gift lets a sender share a personal letter, picture memories, and an invitation in a single link. The sender signs in and assembles the gift. The receiver follows the link, opens an envelope, and plays three mini-games between the personal content screens.

## Feature guide

| If the request is about… | Start here | Check the related behavior |
| --- | --- | --- |
| Sign-in, signup, or sender navigation | `src/App.jsx`, `src/features/auth/components/AuthContainer.jsx`, `src/shared/ui/MainContent.jsx` | Signed-out receiver entry and authenticated sender routes |
| Letter editing or animated reading | `src/features/sender/Letter/LetterContainer.jsx`, `src/features/receiver/Introduction/previewLetter.jsx` | Saved text, local fallback, pagination and line breaks on both sides |
| Pictures and captions | `src/features/sender/message/useLoveCards.js`, `src/features/receiver/PictureMessage.jsx` | Existing image URL after a caption edit, card ordering, and receiver continuation |
| Invitation or soundtrack | `src/features/sender/Invitation/InvitePage.jsx`, `src/features/receiver/FinalMessage.jsx` | Stored location slots, selected image, date display, soundtrack embed, and response |
| Envelope and sharing | `src/features/sender/core/EnvelopeGate.jsx`, `src/features/sender/url/generateGiftURL.jsx`, `src/features/receiver/RecieverUI.jsx` | Link format, receiver navigation, and the distinction between an envelope animation and actual data access control |
| Mini-games or puzzle images | `src/features/games/`, `src/features/sender/game/puzzleUploader/` | Mouse, keyboard, and touch inputs where applicable, game transitions, and whether the receiver uses the uploaded image |

The root [WORKFLOW.md](../WORKFLOW.md) is the owner’s original product sketch. It includes an optional sender-set envelope secret, soundtrack consent, seven-day deletion, personalized game images, and game sounds. Consult the [current implementation gaps](architecture.md#current-implementation-gaps) before promising any of these. For technical changes, follow the current route and its data contract from writer through to receiver. [Architecture](architecture.md), [verification scenarios](verification.md).
