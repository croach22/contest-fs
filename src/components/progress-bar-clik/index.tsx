/**
 * @fileOverview
 * Progress Bar Component that provides visual feedback for media upload and indexing processes.<br><br><hr>
 * ---
 *
 * ### Documentation:
 * > [/docs/components/progress-bar-clik.md](/docs/components/progress-bar-clik.md) *
 * ---
 *
 * ### Related Issues:
 * > [CLK-508](https://clik-dev.atlassian.net/browse/CLK-508): Media Upload Experience Enhancement
 * ---
 *
 * @internal
 * - Implement two-phase progress (upload + indexing)
 * - Implement indexing stage helper function
 *  1. Guess estimated time indexing time for all uploaded files
 *  2. Implement a interval like feature to provide fake partial
 *     updates to the UI.
 */

/**
 * @interface
 * @property title - The STAGE of the upload process.
 * @property feedback - Alert or notify user with a message.
 * @property progress - The progress of the progress bar.
 * @property estimatedTime - The estimated time of the progress bar.
 */
export interface ProgressBarProps {
  title?: string;
  feedback?: string;
  progress?: number;
  estimatedTime?: string;
}

/**
 * This is a progress bar component that displays the progress of a process.
 */
export const ProgressBarClik: React.FC<ProgressBarProps> = ({
  title = "Processing your assets",
  feedback = "Please do not close or refresh your window",
  progress = 0,
  estimatedTime = "10 Minutes remaining",
}: ProgressBarProps) => {
  // Ensure progress is between 0 and 100
  const normalizedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <>
      <div
        className="flex justify-start items-start self-stretch flex-grow-0 flex-shrink-0 gap-3 px-8 py-6 bg-[#181818]"
        role="region"
        aria-label="Progress section"
      >
        <div className="flex justify-start items-center flex-grow-0 flex-shrink-0 w-[1372px] relative gap-6">
          <div className="flex justify-start items-center flex-grow-0 flex-shrink-0 relative gap-[18px]">
            <p className="flex-grow-0 flex-shrink-0 text-base font-bold text-left text-white">
              {title}
            </p>
            <p className="flex-grow-0 flex-shrink-0 text-sm text-left text-[#868686]">
              {feedback}
            </p>
          </div>
          <div
            className="flex flex-col justify-start items-start flex-grow-0 flex-shrink-0 w-[696px] relative gap-2.5"
            role="progressbar"
            aria-valuenow={normalizedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress bar"
          >
            <svg
              width={708}
              height={12}
              viewBox="0 0 708 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="self-stretch flex-grow-0 flex-shrink-0"
              preserveAspectRatio="none"
            >
              <path
                d="M6 6H702"
                stroke="#F9F7F1"
                strokeOpacity="0.4"
                strokeWidth={12}
                strokeLinecap="round"
              />
            </svg>
            <div
              className="flex flex-col justify-start items-start flex-grow-0 flex-shrink-0 absolute left-0 top-0 gap-2.5"
              style={{ width: `${normalizedProgress}%` }}
            >
              <svg
                width={"100%"}
                height={12}
                viewBox="0 0 149 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="self-stretch flex-grow-0 flex-shrink-0"
                preserveAspectRatio="none"
              >
                <path
                  d="M6 6L143 6"
                  stroke="#38D535"
                  strokeWidth={12}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
          <p className="flex-grow-0 flex-shrink-0 w-[141px] text-sm text-left text-[#868686]">
            {estimatedTime}
          </p>
        </div>
      </div>
    </>
  );
};

export default ProgressBarClik;
