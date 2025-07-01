export interface Transcript {
  items: [
    {
      id: number;
      type: string;
      end_time: string;
      start_time: string;
      alternatives: [
        {
          content: string;
          confidence: string;
        },
      ];
      speaker_label: string;
    },
  ];
  transcripts: [{ transcript: string }];
  audio_segments: [
    {
      id: number;
      items: number[];
      end_time: string;
      start_time: string;
      transcript: string;
      speaker_label: string;
    },
  ];
  speaker_labels: {
    segments: [
      {
        items: [
          {
            end_time: string;
            start_time: string;
            speaker_label: string;
          },
        ];
        end_time: string;
        start_time: string;
        speaker_label: string;
      },
    ];
  };
}
