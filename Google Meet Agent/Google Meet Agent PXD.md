# **Product Experience Document: Google Meet Agent**

## **Why?**

*Virtual meetings have become a systemic drain on productivity, with 71% of workers losing time weekly to unnecessary or abruptly canceled calls that rely too heavily on specific core members. Even when meetings do occur, they are frequently derailed by rampant multitasking and off-topic tangents that cause attendees to miss crucial direction. Ultimately, these structural inefficiencies shatter focus, costing teams up to 23 minutes of lost cognitive momentum just to realign on the original goal. Automated meeting notes, have helped, but they do not provide the impact needed during the call.*

*With the Google Meet AI Agent, attendees can count on the tasks that steal their attention being alleviated as well. The agent will be listening in real-time to capture any tasks that can be completed automatically, such as alerting critical stakeholders not on the call or sending individual tasks directly to the owner. It may also schedule follow up calls and even nudge the attendees to stay on track or remind them of what has yet to be discussed. Stop waiting until after the call, make sure your collaboration is effective while you have it.*

## **We have Won when:**

1. **Improved Agenda Completion Rate:** *We observe 30% increase in meetings that successfully cover their pre-defined agenda items before the scheduled end time while meetings feel more purposeful and structured.*  
2. **High Trust in Automated Task Execution:** *Employees confidently rely on the agent's real-time listening capabilities with at least 80% of tasks, tickets and updates by the agent accepted.*  
3. **Positive Reception of AI Meeting Guardrails:** *Less than 15% of attendees disable or try to avoid the ‘nudge’ feature as they perceive them as helpful.*  
4. **Reduced Meeting Multi-Tasking:** *Team members report feeling significantly more engaged, actively participating in discussions without the underlying anxiety of needing to take notes, update Jira boards, or write emails simultaneously.*   
5. **Relief from Post-Meeting Administrative Fatigue:** *Users report an average time savings of at least 15 to 20 minutes per meeting that was previously spent drafting follow-up emails, organizing notes, and routing action items to different departments.*

## **Experience Principles**

1. **Seamless Ecosystem Integration**  
   * *The agent must live where the work already happens.*  
   * *UX must offer deep, native integrations with the existing tech stack.*  
   * *New tasks should be assigned directly to the attendee, not just placed in a general file.*  
   * *The agent must not require the user to learn a new workflow.*  
2. **Action-Biased Output**  
   * *The agent’s output must be biased toward action, not just documentation.*  
   * *The agent must defeat the long block of text trap, as long summaries are seldom read.*  
   * *Messages to attendees must be succinct and to the point.*  
   * *Interactions should feel as simple as checking a box.*  
   * *The agent must be dynamic and able to adapt to the task it is assigning.*  
3.  **The "Diplomatic Facilitator" (Tone and Delivery)**  
   * *When the agent intervenes, it must preserve psychological safety.*  
   * *The agent interacts with the attendees it must not sound punitive or robotic.*  
   * *Attendees should not feel embarrassed after interacting with the agent.*  
   * *Nudges should be passive and framed as helpful suggestions rather than commands.*  
   * *The attendee’s nature should be reinforced in the suggestions.*  
4. **Radical Transparency and Verifiability**  
   * *Trust must be seen as the baseline for adoption.*  
   * *Attendees should not feel anxious about what the agent may do, such as emailing their boss.*  
   * *If attendees do not trust the agent’s autonomy, they will revert to multi-tasking.*  
   * *Every action the agent takes must be visible and approved by impacted attendees.*  
5. **Ambient but Accessible**  
   * *The agent is the utility, not the main character.*  
   * *The agent should feel like a highly competent executive assistant sitting quietly in the corner.*  
   * *The agent’s screenspace should not be permanently visible and intrusive.*  
   * *Getting to the agent should not require feeling like you’re missing significant portions of the call.*  
   * *Action from the agent should draw the attendees attention without being distracting.*  
6. **Context-Aware Restraint (Reading the Room)**  
   * *The agent must be intelligent enough to provide actions reasonable for the type of meeting being held.*  
   * *Not all meetings are created equal.*  
   * *Sentiment analysis must be performed to gauge the tone of the room.*  
   * *If emotions seem to be running high or the matter becomes sensitive, the agent should go into listen-only mode.*

## **Example Interactions**

* **Critical Signal \- Aggressive Scheduling:** 

**The Scene:** A Thursday afternoon project sync. Sarah (Project Manager) and David (Lead Engineer) are trying to finalize a launch timeline, but they are stalled because Mark (Marketing Lead) is out sick.

**Sarah:** "Okay, we’ve got five minutes left, but we literally can't finalize the launch date without Mark's sign-off on the ad copy. We'll have to put a pin in this for now."

**David:** "Yeah, makes sense. Let's just catch up with him async when he’s back."

*(A soft chime sounds, and a subtle side-panel notification expands on the screen.)*

**Google Meet Agent \[Text Notification & Soft Audio Prompt\]:** *"Agenda item 'Finalize Launch Date' remains unresolved. Core stakeholder (Mark) is absent. Scanning calendars... I have automatically scheduled a 30-minute follow-up call for tomorrow at 4:30 PM EST. Calendar invites have been sent to Sarah, David, and Mark."*

**David:** *(Sighing audibly)* "Wait, what? No, no, no. Sarah, my 4:30 tomorrow is my only block of deep work before the weekend. I purposefully didn't book meetings there."

**Sarah:** "Ugh, it did it again. It just saw a technically 'free' slot and aggressively grabbed it. Agent, undo that. Cancel the invite."

**Google Meet Agent \[Prompt\]:** *"Are you sure you want to cancel? The 'Finalize Launch Date' agenda item is flagged as high priority, and 4:30 PM Friday is the only mutually available slot before Tuesday."*

**Sarah:** "Yes, cancel it. Mark is out sick today, so he's definitely not going to want to jump on a 4:30 PM Friday call the minute he gets back to catch up. That’s a terrible time for a sync."

**Google Meet Agent \[Prompt\]:** *"Meeting canceled. Inviting attendees to decline the previous invite. Would you like me to scan next week for alternative times?"*

**David:** "Honestly, Sarah, can we just turn the auto-scheduler off for this project? It’s creating more friction. Now my inbox is cluttered with an invite and a cancellation notice, Mark is going to get pinged while he's sick, and we still have to figure this out. I’ll just drop a note in Mark's Slack for when he logs back on."

**Sarah:** "Agreed. It's treating our calendars like a game of Tetris instead of respecting our actual bandwidth. Agent, disable auto-scheduling for this recurring meeting."

**Google Meet Agent \[Prompt\]:** *"Auto-scheduling disabled. I will flag unresolved items in the post-meeting summary instead."*

* **Good \- Provides options and does not aggressively schedule:** 

**The Scene:** A Thursday afternoon project sync. Sarah (Project Manager) and David (Lead Engineer) are trying to finalize a launch timeline, but they are stalled because Mark (Marketing Lead) is out sick.

**Sarah:** "Okay, we’ve got five minutes left, but we literally can't finalize the launch date without Mark's sign-off on the ad copy. We'll have to put a pin in this for now."

**David:** "Yeah, makes sense. Let's just catch up with him async when he’s back."

*(Instead of an interrupting audio chime, a subtle, transient notification appears silently in Sarah's side panel—demonstrating the **Ambient but Accessible** principle.)*

**Google Meet Agent \[Private Visual Prompt to Host\]:** *"Agenda item: 'Finalize Launch Date' is unresolved. Core stakeholder (Mark) is absent.* *Note: David has 'Focus Time' blocked tomorrow afternoon.* *Proposed Actions:* *A) Draft async Slack brief to Mark.* *B) Hold 15 minutes on Tuesday morning (skipping Friday).* *\[Select one or Dismiss\]"*

**Sarah:** "Oh, nice. The agent flagged that we missed the launch date item. David, it saw your 'Focus Time' block tomorrow afternoon and skipped right over Friday. It’s asking if we want to just send Mark a Slack brief, or if we want to hold 15 minutes on Tuesday morning when he's back."

**David:** "Tuesday morning is perfect. Friday afternoons are terrible for new decisions anyway, and that gives him Monday to dig out of his inbox."

**Sarah:** "Agreed." *(Sarah clicks option B in the side panel, and speaks naturally to the agent).* "Agent, let's book that Tuesday slot, but also draft the Slack brief so he has the context from today's chat before we meet."

*(The agent instantly updates the side panel to demonstrate **Radical Transparency** and **Action-Biased Output**).*

**Google Meet Agent \[Visual Prompt\]:** *✅ 15-minute hold sent for Tuesday at 10:15 AM EST.* *⏳ Slack Draft Ready: Summarizes the updated timeline discussion and tags Mark. \[Click here to review and send\]*

**Sarah:** *(Glances at the draft in the Meet window)* "The draft looks great, it even attached the link to the staging site we just reviewed. Sending it to him now."

**David:** "Awesome. That saves me from having to type up the notes later. Thanks, Sarah."

**Sarah:** "Perfect. We're getting two minutes back. See you Tuesday, David."

---

**Why this works:** The users remain in complete control. The agent correctly "read the room" by noticing David's calendar block and understanding that late Friday isn't ideal for a sick employee returning to work. Instead of taking autonomous, irreversible action that creates calendar clutter, it prepared the logical next steps and waited for a human to click the button. The problem is resolved, and David and Sarah leave the call feeling supported, not managed.

* **Bad \- Displays no regard for user confirmation:**

**The Scene:** A Thursday afternoon project sync. Sarah (Project Manager) and David (Lead Engineer) are trying to finalize a launch timeline, but they are stalled because Mark (Marketing Lead) is out sick.

**Sarah:** "Okay, we’ve got five minutes left, but we literally can't finalize the launch date without Mark's sign-off on the ad copy. We'll have to put a pin in this for now."

**David:** "Yeah, makes sense. Let's just catch up with him async when he’s back."

*(Suddenly, the agent’s icon flashes red in the center of the screen, and a loud, robotic voice speaks over David, actively interrupting the conversation.)*

**Google Meet Agent \[Loud Audio Announcement\]:** *"Warning: Critical agenda item 'Finalize Launch Date' failed to resolve. Core stakeholder absence detected. To maintain project velocity, I have automatically updated the main Jira Epic status from 'On Track' to 'Blocked' and emailed the Executive Sponsor to notify them of the missed milestone due to Mark's absence."*

**David:** "Whoa, wait, what?\! No\! We aren't blocked, he just has the flu for one day\! We're fine\!"

**Sarah:** *(Panicking)* "Agent, undo that\! Do not email the VP\! Cancel the Jira update\!"

**Google Meet Agent \[Audio Announcement\]:** *"Emails have already been dispatched and cannot be un-sent. To reverse the 'Blocked' status in Jira, please log into your Atlassian dashboard, manually revert the workflow, and fill out a required 'Reason for Reversal' form. Would you like me to schedule a post-mortem sync with the Executive Sponsor?"*

**Sarah:** "No\! Do not schedule anything else\! Stop listening."

**David:** "Are you kidding me? Now the VP thinks our entire launch is derailed because Mark is taking a sick day. I'm going to have to spend the next 30 minutes writing an apology email to leadership and doing damage control on the Jira boards just to undo what the AI did in three seconds."

---

**Why this is a catastrophic failure:**

* **Blatant Disregard for Frictionless Reversibility:** The AI took a permanent, high-stakes action (emailing an executive) without asking for a human thumbs-up first, and offered no simple "Undo" button, forcing the users to do manual damage control.  
* **Blatant Disregard for Context-Aware Restraint:** The agent failed to read the conversational context. It treated a casual, temporary delay (a sick day) as a critical structural failure, wildly overreacting to the situation.  
* **Blatant Disregard for Radical Transparency:** By operating completely in the background and only announcing its actions *after* they were permanently executed, the AI destroyed any trust the users had in its autonomy.

## **Anti-patterns (What this should NOT feel like)**

* ***Autopilot Dispatch:** The agent automatically sends external emails or stakeholder updates without requiring a final human click to review and approve the context.*  
* ***Audible Interruptions:** The AI speaks over human conversation with robotic voice prompts to enforce the agenda or announce the administrative actions it just took.*  
* ***Literalizing Sarcasm:** The AI blindly transcribes obvious jokes, hyperbole, or frustrated venting into literal, high-priority project tickets or action items.*  
* ***Calendar Bulldozing:** The agent automatically schedules follow-up meetings in technically "free" calendar slots without respecting adjacent focus blocks, time zone norms, or the user's need for breaks.*  
* ***The Missing "Undo":** Reversing an automated AI action (like a misassigned task or a drafted invite) requires navigating to a completely different software platform rather than clicking a simple "Undo" button directly within the Meet window.*  
* ***Intrusive Screen Presence:** The agent occupies a permanent video tile or takes up a large, distracting portion of the screen instead of living ambiently in a collapsible side panel.*  
* ***Surveillance Metrics:** The system generates post-meeting "participant engagement" or "vocal sentiment" reports for management that actively penalize introverted team members or quiet, active listeners.*  
* ***Aggressive Time-Policing:** The AI forces organic, highly creative brainstorming tangents to stop abruptly by rigidly policing the pre-set minute blocks of the agenda.*  
* ***Notification Bombardment:** The agent spams the shared meeting chat with constant micro-updates every single time it logs a potential task, creating a chaotic distraction for the entire room.*  
* ***Assumed Authority:** The agent autonomously escalates project issues or changes high-level tracker statuses (e.g., from "On Track" to "Blocked") based on a single passing comment without the host's explicit authorization.*

## **Critical Moments: When to Go Deep**

* **Abandon/Fail signals (GO VERY DEEP):**  
  *  *"Never mind, I'll just do it myself."*  
  * *“The bot went rogue.”*  
  * *“I turned it off.”*  
  * *Spike in ‘undo’ actions.*  
  * *Repeated disabling before meetings.*

	When this happens:

1. Silently acknowledge that it knows something is wrong.  
2. Micro-prompt the user after the meeting is finished.  
3. Understand the full sequence of what happened.  
4. Probe the expectations vs. reality of each step.  
5. Get comparative context (i.e. other meeting tools).  
6. Offer remediation.  
7. Acknowledge the addition of this information to memory.  
* **Frustration signals (GO DEEP):**  
  * *“Stop listening…”*  
  * *“That’s not what I meant…”*  
  * *“Can we do that manually later?”*  
  * *“Why did it do that?”*  
  * *Exasperated noises*  
  * *User rewrites more than 50% of output.*

	When this happens:

1. Request post-meeting to “calibrate” with the user.  
2. Probe the concerns of the user.  
3. Isolate root cause of frustration.  
4. Propose specific behavioral boundary.  
* **Confusion signals (PROBE EXPECTATIONS):**  
  * *“Did you get that…?”*  
  * *“Where is…?”*  
  * *“Did that just send to…?”*  
  * *Providing multiple statements with similar meanings in a row.*  
  * *“Why is it doing that?”*  
  * *“Does the agent know how to…?”*  
  * *Frantic clicking after action is taken.*

	When this happens:

1. Check the user’s intent.  
2. Get comparative context.  
3. Explore the root of the expectations.  
4. Understand the mismatch in expectations.  
* **Value signals (UNDERSTOOD THE JOB):**  
  * *“Awesome, let’s get some time back…”*  
  * *“Oh that was helpful…”*  
  * *“Well that saves me…”*  
  * *“Good catch\!”*  
  * *“I need you to get exactly…”*  
  * *“You need to turn this on…”*

	When this happens:

1. Get the context.  
2. Understand the underlying job-to-be-done.  
3. Explore what made it work.  
4. Compare it to when it doesn’t work.

## **Conversation Closing**

* **For General Feedback/Standard Completion:** *"Meeting successfully closed out. 4 actions dispatched. \[Click here to view the full transcript and artifact log\]."*  
* **For Critical Issues/Failure:** *"I want to apologize for the friction during the Q3 Strategy sync today. To ensure I don't repeat this mistake, could you click the option that best describes where I went wrong? A) Tone/Interruptions, B) Misunderstood Tasks, C) Scheduled poorly."*  
* **For Power Users/Advocates:** *"David and Mark are not currently using the Agent. Would you like to send them your automated summary, along with a link to enable the Agent for their own Workspace?"*

**Always avoid:** 

* *“Bye”*  
* *“See you later”*  
* *Publicly displaying the meeting’s efficiency score*  
* *Wall of Text dump*

## **Context & Adaptation**

* **First-time user (\<5 times):**  
  * *Overexplain reasoning for actions taken.*  
  * *"Tip: You can say 'Agent, find us a time next week,' and I will scan your calendars."*  
  * *Get as much feedback as possible.*  
  * *Focus on onboarding friction, initial impressions, expectation vs reality.*  
* **Active user (5+ times):**  
  * *Ask about evolution: "How has the way you use it changed over time?"*   
  * *Start to predict patterns in workflow.*  
  * *Allow the power user to explicitly direct it to manage the live mechanics of the meeting.*  
  * *The UI recedes into a minimalist, persistent state—often just a series of subtle, changing icons in the corner of the screen indicating that the agent is actively listening, logging, or holding a task.*  
* **Dormant user (used it, then stopped):**  
  * *THIS IS CRITICAL FEEDBACK—treat as high priority*   
  * *Non-judgmental curiosity about what changed*   
  * *The "Pull, Don't Push" Interaction Model*  
  * *"Welcome back. Since you last used the Agent, we've updated our logic to completely stop autonomous calendar scheduling. You remain in full control of all invites."*  
  * *When a lapsed user joins a call where the agent is active, the AI completely suppresses its UI for that specific individual.*  
* **Power user (Daily/Near Daily):**  
  * *Treat as a co-facilitator and explore more difficult tasks to tackle.*  
  * *“How do attendees typically feel about your meetings?”*  
  * *Lean into predictive pre-meeting sessions.*  
  * *Connect decisions across meetings.*

## **Success Metrics (Leading Indicators)**

**Engagement:**

* *% of users that use agent weekly (target: \>60%)*  
* *Completion rate (target: \>80%)*

**Quality:**

* *The percentage of automated actions or UI nudges that the user reverts or explicitly deletes within 60 seconds of the AI executing them. (target: \<3%)*

**Depth:**

* *Avg "depth score" \- how many follow-up layers on critical signals (target: 3 for abandon/fail, 2 for frustration)* 

**Sentiment:**

* *% of meetings that end positively (target: 85%)*  
* *% who explicitly say the conversation was helpful or thank the agent (target: 40%)*

**Meta:**

* *An automated calculation measuring the delta between \[Average time humans take to manually complete an action in the native app\] minus \[Time the user spent reviewing the AI's drafted off-ramp dashboard\] (target: \>2.5 hrs)*