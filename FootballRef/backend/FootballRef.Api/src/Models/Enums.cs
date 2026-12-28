namespace FootballRef.Api.Models;

// U bazi se cuvaju kao tekst (npr. FirstHalf -> FIRST_HALF), vidi EnumMapping.

public enum UserRole { Admin, Referee, Delegate, ClubRepresentative }

public enum TeamCategory { Senior, Youth, Cadet, Pioneer, Petlic }

public enum MemberType { Player, Staff }

public enum PlayerPosition { Gk, Df, Mf, Fw }

public enum StaffRole { HeadCoach, AssistantCoach, GoalkeeperCoach, Physio, Doctor, TeamManager }

public enum MatchStatus { Scheduled, Live, Played }

public enum OfficialRole { Referee, Assistant1, Assistant2, FourthOfficial, Delegate, Var, Avar }

public enum LineupRole { Starter, Substitute, Staff }

public enum EventType { Goal, OwnGoal, Penalty, MissedPenalty, YellowCard, RedCard, Substitution }

public enum EventPhase { BeforeMatch, FirstHalf, SecondHalf, AfterMatch }

public enum HalfType { FirstHalf, SecondHalf }

public enum DocumentType { Mup }

// Delovi delegatovog izvestaja, stavke koje se ocenjuju i ocena stavke; vidi AssessmentRules.
public enum AssessmentSection
{
    General, MatchControl, DisciplinaryControl, PhysicalCondition, Teamwork, Personality, FinalConclusion, PositivePoints,
    PointsForImprovement, Performance,
}

public enum AssessmentCriterion
{
    CloseToPlay, DiagonalMovement, ReadyToAct, EntersPenaltyArea, RestartPositioning, // glavni sudija
    OffsideDecisions, AssistantPositioning, RefereeTeamwork, NearbyFouls, RestartControl, // pomocni sudija
}

public enum MatchDifficulty { Normal, Difficult, VeryDifficult }

public enum Rating { Plus, Neutral, Minus }
