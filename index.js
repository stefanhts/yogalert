import axios from 'axios';
import AWS from 'aws-sdk'

const URL = "https://app.rockgympro.com/b/widget/?a=fcfeed&&widget_guid=d2e233ef271944e98b16c6514f333784&random=67da1276ea490&iframeid=rgpiframe67da12764abe2&mode=e&feed_limited_to_category_guid=&start=1740286800&end=1743912000&_=1742344823015";
const SEARCH_TEXT = "Flow and Glow with Bre";
const SNS_TOPIC_ARN = "<my-topic>";
AWS.config.update({ region: "us-east-1" });
const sns = new AWS.SNS();

async function getData() {
    try {
        const response = await axios.get(URL);
        return response.data;
    } catch (error) {
        console.error("Error fetching data:", error);
        return [];
    }
}

export const handler = async (data) => {
    try {
        const data = await getData();

        const matchingEvents = data
            .filter(
                (item) => item.title.includes(SEARCH_TEXT) && !item.title.includes("Full"))
            .map((item) => {
                const match = item.title.match(/(\d+) spaces/);
                const openings = match ? parseInt(match[1], 10) : 0;
                return {
                    date: item.start.split("T")[0],
                    openings
                };
            });

        if (matchingEvents.length > 0) {
            console.log(`✅ Found ${matchingEvents.length} event(s):`, matchingEvents);

            // Format event details for notification
            const events = matchingEvents.map((item) => `${item.date}: ${openings} spots`).join("\n");
            const message = `🚀 Open Yoga Sessions: \n ${events}`;

            // Send SNS Notification
            await sns
                .publish({
                    Message: message,
                    TopicArn: SNS_TOPIC_ARN,
                })
                .promise();

            console.log("📩 Notification Sent via AWS SNS!");
        } else {
            console.log(`❌ No open slots for "${SEARCH_TEXT}".`);
        }
    } catch (error) {
        console.error("Error processing Lambda function:", error);
    }
};
