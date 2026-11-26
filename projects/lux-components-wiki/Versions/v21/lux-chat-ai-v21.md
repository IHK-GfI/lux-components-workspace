# Lux-Chat-AI

Die Komponente zeigt die Timeline eines Backend-Chats an. Antworten werden über
einen POST-Stream übertragen; beim erneuten Laden werden dieselben Turn-Steps
aus der Timeline dargestellt. Ein laufender Turn sperrt das Senden, ohne einen
bereits eingegebenen Entwurf zu löschen.

## Inputs und Models

| Name | Typ | Beschreibung |
| --- | --- | --- |
| luxBaseUrl | string | Basis-URL der Backend-API einschließlich `/api`. |
| luxUserName | string | Anzeigename für eigene Nachrichten. |
| luxAssistantName | string | Anzeigename des Assistenten. |
| luxStandardWelcomeMessage | string | Lokale Begrüßungsnachricht. |
| luxChatId | string | ID des ausgewählten Chats; als Model bindbar. |
| luxAutoFocus | boolean | Aktiviert den Autofokus der Eingabe. |
| chatPopupMode | boolean | Aktiviert die Popup-Bedienelemente; als Model bindbar. |
| luxChatReferenceRegex | RegExp | Muster zum Erkennen von Quellenreferenzen im Antworttext. |
| luxChatShowMetadata | boolean | Vorhandener Input; die Metadatenanzeige ist derzeit nicht daran gebunden. |

## Outputs

| Name | Typ | Beschreibung |
| --- | --- | --- |
| luxChatIdChange | string | Meldet eine Änderung der Chat-ID. |
| chatPopupModeChange | boolean | Meldet Änderungen des Popup-Modus. |
| chatClose | void | Meldet den Schließwunsch. |
| chatFullscreen | boolean | Meldet den Vollbildzustand. |
| luxChatTitleClicked | void | Vorhandener Output; der Titel ist derzeit nicht mit diesem Output verbunden. |

## Verhalten bei Unterbrechungen

Ein akzeptierter Turn wird nach einer Unterbrechung anhand seiner Turn-ID mit
der geladenen Timeline abgeglichen. Nicht bestätigte Eingaben bleiben zum
erneuten Senden im Speicher der Komponente. Beim Wechsel zu einem anderen Chat
wird der Stream abgebrochen; laut Backend-Vertrag kann dies den laufenden Turn
beenden. Der Abbruch- und der Pagination-Button sind derzeit nicht aktiviert.
