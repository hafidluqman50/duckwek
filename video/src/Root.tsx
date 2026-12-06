import React from 'react'
import { Composition } from 'remotion'
import './fonts'
import { Teaser } from './scenes/Teaser'
import { Launch } from './scenes/Launch'
import { Story } from './scenes/Story'
import { GameplayReal } from './scenes/GameplayReal'
import { PhoneApp } from './real/PhoneApp'
import { StageApp } from './real/StageApp'
import { TutorialPhone } from './tutorial/TutorialPhone'
import { TutorialStage } from './tutorial/TutorialStage'
import { TT } from './tutorial/scenario'
import { Tutorial } from './scenes/Tutorial'

export const Root: React.FC = () => (
  <>
    <Composition id="story-9x16" component={Story} width={1080} height={1920} fps={30} durationInFrames={900} />
    <Composition id="story-16x9" component={Story} width={1920} height={1080} fps={30} durationInFrames={900} />
    <Composition id="teaser-9x16" component={Teaser} width={1080} height={1920} fps={30} durationInFrames={600} />
    <Composition id="teaser-16x9" component={Teaser} width={1920} height={1080} fps={30} durationInFrames={600} />
    <Composition id="launch-9x16" component={Launch} width={1080} height={1920} fps={30} durationInFrames={1080} />
    <Composition id="launch-16x9" component={Launch} width={1920} height={1080} fps={30} durationInFrames={1080} />
    <Composition id="gameplay-9x16" component={GameplayReal} width={1080} height={1920} fps={30} durationInFrames={1560} />
    <Composition id="gameplay-16x9" component={GameplayReal} width={1920} height={1080} fps={30} durationInFrames={1560} />
    <Composition id="phone-app" component={PhoneApp} width={390} height={844} fps={30} durationInFrames={1560} />
    <Composition id="stage-app" component={StageApp} width={1920} height={1080} fps={30} durationInFrames={1560} />
    {/* Plan 0025: tutorial captures (real components + real engine) */}
    <Composition id="tutorial-16x9" component={Tutorial} width={1920} height={1080} fps={30} durationInFrames={TT.end} />
    <Composition id="tutorial-9x16" component={Tutorial} width={1080} height={1920} fps={30} durationInFrames={TT.end} />
    <Composition id="tut-phone" component={TutorialPhone} width={390} height={844} fps={30} durationInFrames={TT.end} />
    <Composition id="tut-stage" component={TutorialStage} width={1920} height={1080} fps={30} durationInFrames={TT.end} />
  </>
)
