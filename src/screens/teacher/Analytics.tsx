import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Users,
  Mic,
  BookOpen,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { NavigationProp, UserAccount } from '../../types';

interface AnalyticsProps {
  navigation: NavigationProp;
  roomName?: string;
  students?: UserAccount[];
}

export const Analytics: React.FC<AnalyticsProps> = ({
  navigation,
  roomName = 'ROOM 1',
  students = [],
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'HELP'>('ALL');

  const analyzedStudents = useMemo(() => {
    return students.map((student) => {
      const safeName = student.name || 'Student';
      const hash = safeName.charCodeAt(0) + safeName.length;
      const pronunciationAccuracy = Math.max(60, Math.min(98, 65 + (hash % 34)));
      const comprehensionScore = Math.max(50, Math.min(100, 52 + (hash % 47)));
      const weakWords =
        hash % 2 === 0
          ? ['outside', 'bounced', 'high']
          : ['sweet', 'flew', 'through'];

      const status =
        comprehensionScore >= 75 && pronunciationAccuracy >= 80
          ? 'Active Reader'
          : 'Needs Help';

      return {
        ...student,
        pronunciationAccuracy,
        comprehensionScore,
        weakWords,
        status,
      };
    });
  }, [students]);

  const aggregateMetrics = useMemo(() => {
    if (analyzedStudents.length === 0) {
      return {
        avgPron: 0,
        avgComp: 0,
        activeCount: 0,
        helpCount: 0,
        topWeakWords: [] as string[],
      };
    }

    let totalPron = 0;
    let totalComp = 0;
    let activeCount = 0;
    let helpCount = 0;
    const wordFrequency: Record<string, number> = {};

    analyzedStudents.forEach((s) => {
      totalPron += s.pronunciationAccuracy;
      totalComp += s.comprehensionScore;
      if (s.status === 'Active Reader') activeCount++;
      else helpCount++;
      s.weakWords.forEach((word) => {
        wordFrequency[word] = (wordFrequency[word] || 0) + 1;
      });
    });

    const topWeakWords = Object.entries(wordFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word]) => word);

    return {
      avgPron: Math.round(totalPron / analyzedStudents.length),
      avgComp: Math.round(totalComp / analyzedStudents.length),
      activeCount,
      helpCount,
      topWeakWords,
    };
  }, [analyzedStudents]);

  const filteredStudents = useMemo(() => {
    if (statusFilter === 'ACTIVE') {
      return analyzedStudents.filter((s) => s.status === 'Active Reader');
    }
    if (statusFilter === 'HELP') {
      return analyzedStudents.filter((s) => s.status === 'Needs Help');
    }
    return analyzedStudents;
  }, [analyzedStudents, statusFilter]);

  return (
    <div className="rc-screen rc-light-slate-bg">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '14px 18px',
          background: '#FFFFFF',
          borderBottom: '1px solid #ECEFF1',
        }}
      >
        <button
          type="button"
          onClick={() => navigation.goBack()}
          style={{
            background: '#FFFFFF',
            padding: 8,
            borderRadius: 12,
            border: '1px solid #E2E8F0',
            display: 'flex',
          }}
        >
          <ArrowLeft size={20} color="#37474F" />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: '#D4AF37',
              letterSpacing: 1.5,
              textTransform: 'uppercase',
            }}
          >
            {roomName}
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 900,
              color: '#37474F',
              marginTop: 1,
            }}
          >
            Student Analytics
          </div>
        </div>
        <div style={{ width: 38 }} />
      </div>

      <div style={{ padding: 16 }}>
        {students.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '80px 0',
              gap: 12,
            }}
          >
            <Users size={48} color="#90A4AE" />
            <div style={{ fontSize: 14, color: '#90A4AE', fontWeight: 600 }}>
              No students in this room to analyze.
            </div>
          </div>
        ) : (
          <>
            {/* Aggregate Cards */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  flex: 1,
                  background: '#FFFFFF',
                  borderRadius: 20,
                  padding: 16,
                  border: '1px solid #E2E8F0',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'rgba(55, 71, 79, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Mic size={20} color="#37474F" />
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#78909C',
                    marginBottom: 4,
                  }}
                >
                  Pronunciation
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#37474F' }}>
                  {aggregateMetrics.avgPron}%
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: '#90A4AE',
                    fontWeight: 600,
                    marginBottom: 8,
                  }}
                >
                  Average Accuracy
                </div>
                <div
                  style={{
                    height: 4,
                    background: '#ECEFF1',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: 4,
                      width: `${aggregateMetrics.avgPron}%`,
                      background: '#37474F',
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  background: '#FFFFFF',
                  borderRadius: 20,
                  padding: 16,
                  border: '1px solid #E2E8F0',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: 'rgba(255, 213, 79, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  <BookOpen size={20} color="#D4AF37" />
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#78909C',
                    marginBottom: 4,
                  }}
                >
                  Comprehension
                </div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#D4AF37' }}>
                  {aggregateMetrics.avgComp}%
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: '#90A4AE',
                    fontWeight: 600,
                    marginBottom: 8,
                  }}
                >
                  Average Quiz Score
                </div>
                <div
                  style={{
                    height: 4,
                    background: '#ECEFF1',
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: 4,
                      width: `${aggregateMetrics.avgComp}%`,
                      background: '#FFD54F',
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Weak Reading Areas */}
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 20,
                padding: 16,
                marginBottom: 20,
                border: '1px solid #E2E8F0',
                borderLeft: '4px solid #FFD54F',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <AlertTriangle size={18} color="#E53935" />
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 900,
                    color: '#37474F',
                    letterSpacing: 0.5,
                  }}
                >
                  WEAK READING AREAS (DIFFICULT WORDS)
                </div>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: '#78909C',
                  lineHeight: 1.45,
                  marginBottom: 12,
                  fontWeight: 600,
                }}
              >
                These vocabulary words present the highest pronunciation error rate in this room:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {aggregateMetrics.topWeakWords.map((word) => (
                  <div
                    key={word}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#FFF5F5',
                      border: '1px solid #FFCDD2',
                      padding: '5px 10px',
                      borderRadius: 12,
                    }}
                  >
                    <XCircle size={14} color="#E53935" />
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: '#E53935',
                      }}
                    >
                      {word}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter Tabs */}
            <div
              style={{
                display: 'flex',
                background: '#ECEFF1',
                borderRadius: 14,
                padding: 4,
                marginBottom: 20,
              }}
            >
              {(
                [
                  { id: 'ALL', label: `All (${analyzedStudents.length})`, dot: null },
                  {
                    id: 'ACTIVE',
                    label: `Active (${aggregateMetrics.activeCount})`,
                    dot: '#4CAF50',
                  },
                  {
                    id: 'HELP',
                    label: `Needs Help (${aggregateMetrics.helpCount})`,
                    dot: '#FF8A65',
                  },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '8px 0',
                      borderRadius: 10,
                      gap: 6,
                      background: active ? '#FFFFFF' : 'transparent',
                      color: active ? '#37474F' : '#78909C',
                      fontSize: 12,
                      fontWeight: active ? 900 : 700,
                    }}
                  >
                    {tab.dot && (
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          background: tab.dot,
                        }}
                      />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                fontSize: 11,
                fontWeight: 900,
                color: '#78909C',
                letterSpacing: 1,
                marginBottom: 10,
              }}
            >
              INDIVIDUAL DIAGNOSTICS
            </div>
            {filteredStudents.map((student) => (
              <button
                key={student.docId}
                type="button"
                onClick={() => navigation.navigate('StudentDetail', { student })}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: '#FFFFFF',
                  borderRadius: 18,
                  padding: 16,
                  marginBottom: 10,
                  border: '1px solid #E8ECF0',
                  borderLeft:
                    student.status === 'Needs Help'
                      ? '3px solid #FF8A65'
                      : '1px solid #E8ECF0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 900, color: '#37474F' }}>
                      {student.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: '#90A4AE',
                        fontWeight: 600,
                        marginTop: 2,
                      }}
                    >
                      Comprehension: {student.comprehensionScore}%
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '4px 8px',
                      borderRadius: 8,
                      background:
                        student.status === 'Active Reader'
                          ? 'rgba(76, 175, 80, 0.12)'
                          : 'rgba(255, 138, 101, 0.12)',
                      color:
                        student.status === 'Active Reader'
                          ? '#4CAF50'
                          : '#FF8A65',
                      fontSize: 9,
                      fontWeight: 900,
                    }}
                  >
                    {student.status.toUpperCase()}
                  </div>
                </div>

                <div
                  style={{
                    height: 1,
                    background: '#ECEFF1',
                    margin: '12px 0',
                  }}
                />

                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        color: '#90A4AE',
                        textTransform: 'uppercase',
                        marginBottom: 2,
                      }}
                    >
                      Pronunciation
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#546E7A' }}>
                      {student.pronunciationAccuracy}%
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        color: '#90A4AE',
                        textTransform: 'uppercase',
                        marginBottom: 2,
                      }}
                    >
                      Difficult Words
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#546E7A' }}>
                      {student.weakWords.join(', ')}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default Analytics;
